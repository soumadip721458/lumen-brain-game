import React, { useCallback, useEffect, useRef, useState } from 'react';
import Peer, { DataConnection } from 'peerjs';
import { useLanguage } from '../context/LanguageContext';
import {
  AIDifficulty,
  BattleFinalStats,
  BattleModeType,
  BattlePeerMessage,
  BattlePlayerProfile,
  PEER_QUICK_LOBBY_PREFIX,
  PEER_ROOM_PREFIX,
  calculateBattleXpAndRank,
  generateRoomCode,
  getInitials,
  pickSmartBotProfile,
} from '../utils/battleEngine';
import { GAMING_AVATARS, getAvatarDef } from '../utils/profile';
import { generateSeedCode } from '../utils/rng';
import {
  MindBattleAntiCheatTracker,
  SlidingWindowRateLimiter,
  createMindBattleTracker,
  validateMindBattlePeerMessage,
} from '../utils/security';
import { soundEngine } from '../utils/sound';
import { MindBattleArena } from './MindBattleArena';
import { LobbyTab, MindBattleLobby } from './MindBattleLobby';
import { MindBattleResult } from './MindBattleResult';
import { OfflineMultiplayerDialog } from './OfflineMultiplayerDialog';

const VALID_AVATAR_IDS = new Set(GAMING_AVATARS.map((a) => a.id));

export type MindBattleStage = 'lobby' | 'playing' | 'result';

interface MindBattleFlowProps {
  playerName: string;
  playerAvatarId: string;
  playerPhotoUrl: string | null;
  rankLabel: string;
  muted: boolean;
  initialRoomCode: string | null;
  onSavePlayerName: (name: string) => void;
  onRecordBattleResult: (outcome: 'win' | 'loss' | 'draw', xpEarned: number) => void;
  onToggleMute: () => void;
  onStageChange: (stage: MindBattleStage) => void;
  onOpenExamArena?: () => void;
  onExitHome: () => void;
}

const EMPTY_OPPONENT_LIVE = {
  score: 0,
  streak: 0,
  correctCount: 0,
  wrongCount: 0,
};

const EMPTY_FINAL_STATS: BattleFinalStats = {
  score: 0,
  correctCount: 0,
  wrongCount: 0,
  maxStreak: 0,
};

const PLAYER_ACCENT_HEX = '#22D3EE';
const QUICK_SLOT_ID = `${PEER_QUICK_LOBBY_PREFIX}slot-1`;

export const MindBattleFlow: React.FC<MindBattleFlowProps> = ({
  playerName,
  playerAvatarId,
  playerPhotoUrl,
  rankLabel,
  muted,
  initialRoomCode,
  onSavePlayerName,
  onRecordBattleResult,
  onToggleMute,
  onStageChange,
  onOpenExamArena,
  onExitHome,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const avatarAccent = getAvatarDef(playerAvatarId).accentHex || PLAYER_ACCENT_HEX;

  const [stage, setStage] = useState<MindBattleStage>('lobby');
  const [offlineDialogOpen, setOfflineDialogOpen] = useState<boolean>(false);
  const [pendingOfflineName, setPendingOfflineName] = useState<string>(playerName);
  const [matchKey, setMatchKey] = useState<number>(0);
  const [seed, setSeed] = useState<string>(() => generateSeedCode());
  const [mode, setMode] = useState<BattleModeType>('quick-online');
  const [activeRoomCode, setActiveRoomCode] = useState<string | undefined>(
    initialRoomCode ?? undefined
  );

  const [localPlayer, setLocalPlayer] = useState<BattlePlayerProfile>(() => {
    const clean = playerName.trim() || (isBn ? 'খেলোয়াড় ১' : 'Player 1');
    return {
      name: clean,
      initials: getInitials(clean),
      accentHex: avatarAccent,
      avatarId: playerAvatarId,
      photoUrl: playerPhotoUrl,
      rankLabel,
      isBot: false,
    };
  });
  const [opponent, setOpponent] = useState<BattlePlayerProfile>(() =>
    pickSmartBotProfile('medium', lang, true)
  );

  // Quick Online Match state
  const [quickSearchState, setQuickSearchState] = useState<'idle' | 'searching' | 'matched'>(
    'idle'
  );
  const [quickSecondsLeft, setQuickSecondsLeft] = useState<number>(5);
  const [matchedOpponent, setMatchedOpponent] = useState<BattlePlayerProfile | null>(null);

  // Friend P2P (PeerJS) state
  const [hostedRoomCode, setHostedRoomCode] = useState<string | null>(null);
  const [friendStatus, setFriendStatus] = useState<
    'idle' | 'hosting' | 'joining' | 'connected' | 'error'
  >('idle');
  const [friendError, setFriendError] = useState<string | null>(null);
  const [p2pConnected, setP2pConnected] = useState<boolean>(false);

  // Live & Final stats
  const [remoteOpponentState, setRemoteOpponentState] = useState(EMPTY_OPPONENT_LIVE);
  const [playerFinalStats, setPlayerFinalStats] = useState<BattleFinalStats>(EMPTY_FINAL_STATS);
  const [opponentFinalStats, setOpponentFinalStats] =
    useState<BattleFinalStats>(EMPTY_FINAL_STATS);
  const [rematchStatus, setRematchStatus] = useState<'idle' | 'waiting' | 'incoming'>('idle');

  // Refs for WebRTC & timers
  const peerRef = useRef<Peer | null>(null);
  const connRef = useRef<DataConnection | null>(null);
  const quickIntervalRef = useRef<number | null>(null);
  const quickFallbackTimeoutRef = useRef<number | null>(null);
  const quickLaunchTimeoutRef = useRef<number | null>(null);
  const joinTimeoutRef = useRef<number | null>(null);
  const quickResolvedRef = useRef<boolean>(false);
  const remoteFinalRef = useRef<BattleFinalStats | null>(null);
  const localPlayerRef = useRef<BattlePlayerProfile>(localPlayer);
  const langRef = useRef(lang);
  // Anti-hijack room lock, anti-spoofing tracker, and matchmaking/message rate limiters
  const roomLockedRef = useRef<boolean>(false);
  const antiCheatRef = useRef<MindBattleAntiCheatTracker>(createMindBattleTracker());
  const inboundLimiterRef = useRef<SlidingWindowRateLimiter>(
    new SlidingWindowRateLimiter(18, 3000)
  );
  const roomActionLimiterRef = useRef<SlidingWindowRateLimiter>(
    new SlidingWindowRateLimiter(6, 30_000, 1200)
  );
  const rematchStatusRef = useRef(rematchStatus);

  useEffect(() => {
    rematchStatusRef.current = rematchStatus;
  }, [rematchStatus]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    localPlayerRef.current = localPlayer;
  }, [localPlayer]);

  useEffect(() => {
    onStageChange(stage);
  }, [stage, onStageChange]);

  const clearTimers = useCallback(() => {
    if (quickIntervalRef.current !== null) {
      window.clearInterval(quickIntervalRef.current);
      quickIntervalRef.current = null;
    }
    if (quickFallbackTimeoutRef.current !== null) {
      window.clearTimeout(quickFallbackTimeoutRef.current);
      quickFallbackTimeoutRef.current = null;
    }
    if (quickLaunchTimeoutRef.current !== null) {
      window.clearTimeout(quickLaunchTimeoutRef.current);
      quickLaunchTimeoutRef.current = null;
    }
    if (joinTimeoutRef.current !== null) {
      window.clearTimeout(joinTimeoutRef.current);
      joinTimeoutRef.current = null;
    }
  }, []);

  const destroyPeer = useCallback(() => {
    if (connRef.current) {
      try {
        connRef.current.close();
      } catch {
        // Ignore close errors
      }
      connRef.current = null;
    }
    if (peerRef.current) {
      try {
        peerRef.current.destroy();
      } catch {
        // Ignore destroy errors
      }
      peerRef.current = null;
    }
    roomLockedRef.current = false;
    antiCheatRef.current = createMindBattleTracker();
    inboundLimiterRef.current.reset();
    setP2pConnected(false);
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      destroyPeer();
    };
  }, [clearTimers, destroyPeer]);

  const sendPeerMessage = useCallback((msg: BattlePeerMessage) => {
    const conn = connRef.current;
    if (!conn || !conn.open) return;
    try {
      conn.send(msg);
    } catch {
      // Ignore transient send errors
    }
  }, []);

  const buildLocalProfile = useCallback(
    (cleanName: string): BattlePlayerProfile => {
      const profile: BattlePlayerProfile = {
        name: cleanName,
        initials: getInitials(cleanName),
        accentHex: avatarAccent,
        avatarId: playerAvatarId,
        photoUrl: playerPhotoUrl,
        rankLabel,
        isBot: false,
      };
      localPlayerRef.current = profile;
      setLocalPlayer(profile);
      return profile;
    },
    [avatarAccent, playerAvatarId, playerPhotoUrl, rankLabel]
  );

  const launchBattle = useCallback(
    (
      nextMode: BattleModeType,
      nextSeed: string,
      nextOpponent: BattlePlayerProfile,
      roomCode?: string
    ) => {
      remoteFinalRef.current = null;
      setMode(nextMode);
      setSeed(nextSeed);
      setOpponent(nextOpponent);
      setActiveRoomCode(roomCode);
      setRemoteOpponentState(EMPTY_OPPONENT_LIVE);
      setPlayerFinalStats(EMPTY_FINAL_STATS);
      setOpponentFinalStats(EMPTY_FINAL_STATS);
      setRematchStatus('idle');
      setMatchKey((k) => k + 1);
      setStage('playing');
    },
    []
  );

  const wireConnectionHandlers = useCallback(
    (
      conn: DataConnection,
      role: 'host' | 'guest',
      battleMode: BattleModeType,
      roomCode?: string
    ) => {
      connRef.current = conn;
      roomLockedRef.current = true;
      antiCheatRef.current = createMindBattleTracker();
      inboundLimiterRef.current.reset();

      conn.on('open', () => {
        if (connRef.current !== conn) return;
        if (joinTimeoutRef.current !== null) {
          window.clearTimeout(joinTimeoutRef.current);
          joinTimeoutRef.current = null;
        }
        setP2pConnected(true);
        setFriendError(null);

        if (role === 'guest') {
          const me = localPlayerRef.current;
          sendPeerMessage({
            type: 'HELLO',
            name: me.name,
            rankLabel: me.rankLabel,
            accentHex: me.accentHex,
            avatarId: me.avatarId,
            photoUrl: me.photoUrl,
          });
        }
      });

      conn.on('data', (raw) => {
        // Ignore messages from stale or unauthorized connections
        if (connRef.current !== conn) return;

        // Inbound flood protection (sliding window)
        if (!inboundLimiterRef.current.tryConsume().allowed) {
          return;
        }

        // Strict schema, role authorization, URL sanitization, and monotonic anti-spoofing bounds
        const msg = validateMindBattlePeerMessage(
          raw,
          role,
          antiCheatRef.current,
          VALID_AVATAR_IDS
        );
        if (!msg) return;

        switch (msg.type) {
          case 'HELLO': {
            quickResolvedRef.current = true;
            clearTimers();

            const oppProfile: BattlePlayerProfile = {
              name: msg.name,
              initials: getInitials(msg.name),
              accentHex: msg.accentHex,
              avatarId: msg.avatarId || 'prism-falcon',
              photoUrl: msg.photoUrl ?? null,
              rankLabel: msg.rankLabel || (langRef.current === 'bn' ? 'প্রতিদ্বন্দ্বী' : 'Challenger'),
              isBot: false,
            };

            const sharedSeed = generateSeedCode();
            const me = localPlayerRef.current;
            sendPeerMessage({
              type: 'MATCH_START',
              seed: sharedSeed,
              hostName: me.name,
              hostRank: me.rankLabel,
              hostAccent: me.accentHex,
              hostAvatarId: me.avatarId,
              hostPhotoUrl: me.photoUrl,
            });

            soundEngine.playLevelUp();
            if (battleMode === 'quick-online') {
              setMatchedOpponent(oppProfile);
              setQuickSearchState('matched');
              quickLaunchTimeoutRef.current = window.setTimeout(() => {
                setQuickSearchState('idle');
                launchBattle('quick-online', sharedSeed, oppProfile);
              }, 950);
            } else {
              setFriendStatus('connected');
              setHostedRoomCode(null);
              launchBattle('friend-p2p', sharedSeed, oppProfile, roomCode);
            }
            break;
          }

          case 'MATCH_START': {
            quickResolvedRef.current = true;
            clearTimers();

            const oppProfile: BattlePlayerProfile = {
              name: msg.hostName,
              initials: getInitials(msg.hostName),
              accentHex: msg.hostAccent,
              avatarId: msg.hostAvatarId || 'cyber-fox',
              photoUrl: msg.hostPhotoUrl ?? null,
              rankLabel: msg.hostRank || (langRef.current === 'bn' ? 'প্রতিদ্বন্দ্বী' : 'Challenger'),
              isBot: false,
            };

            soundEngine.playLevelUp();
            if (battleMode === 'quick-online') {
              setMatchedOpponent(oppProfile);
              setQuickSearchState('matched');
              quickLaunchTimeoutRef.current = window.setTimeout(() => {
                setQuickSearchState('idle');
                launchBattle('quick-online', msg.seed, oppProfile);
              }, 950);
            } else {
              setFriendStatus('connected');
              setHostedRoomCode(null);
              launchBattle('friend-p2p', msg.seed, oppProfile, roomCode);
            }
            break;
          }

          case 'SCORE_UPDATE': {
            setRemoteOpponentState({
              score: msg.score,
              streak: msg.streak,
              correctCount: msg.correctCount,
              wrongCount: msg.wrongCount,
            });
            break;
          }

          case 'MATCH_FINISH': {
            const finalStats: BattleFinalStats = {
              score: msg.score,
              correctCount: msg.correctCount,
              wrongCount: msg.wrongCount,
              maxStreak: msg.maxStreak,
            };
            remoteFinalRef.current = finalStats;
            setOpponentFinalStats(finalStats);
            break;
          }

          case 'REMATCH_REQUEST': {
            setRematchStatus('incoming');
            soundEngine.playTick(false);
            break;
          }

          case 'REMATCH_ACCEPT': {
            // Only honor REMATCH_ACCEPT if we actually requested a rematch
            if (rematchStatusRef.current !== 'waiting') return;
            remoteFinalRef.current = null;
            setRemoteOpponentState(EMPTY_OPPONENT_LIVE);
            setPlayerFinalStats(EMPTY_FINAL_STATS);
            setOpponentFinalStats(EMPTY_FINAL_STATS);
            setRematchStatus('idle');
            setSeed(msg.seed);
            setMatchKey((k) => k + 1);
            soundEngine.playLevelUp();
            setStage('playing');
            break;
          }
        }
      });

      conn.on('close', () => {
        if (connRef.current === conn) {
          setP2pConnected(false);
        }
      });

      conn.on('error', () => {
        if (connRef.current === conn) {
          setP2pConnected(false);
        }
      });
    },
    [clearTimers, launchBattle, sendPeerMessage]
  );

  /* ============================================================================
   * MODE 1: QUICK ONLINE MATCH (5-SECOND RADAR + SEAMLESS SMART AI BOT FALLBACK)
   * ============================================================================ */
  const handleCancelQuickSearch = useCallback(() => {
    quickResolvedRef.current = true;
    clearTimers();
    destroyPeer();
    setQuickSearchState('idle');
    setQuickSecondsLeft(5);
    setMatchedOpponent(null);
  }, [clearTimers, destroyPeer]);

  const handleStartQuickSearch = useCallback(
    (cleanName: string) => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        soundEngine.playWrong();
        setPendingOfflineName(cleanName);
        setOfflineDialogOpen(true);
        return;
      }

      clearTimers();
      destroyPeer();
      buildLocalProfile(cleanName);

      quickResolvedRef.current = false;
      setQuickSearchState('searching');
      setQuickSecondsLeft(5);
      setMatchedOpponent(null);

      // Visual 5-second radar countdown
      let seconds = 5;
      quickIntervalRef.current = window.setInterval(() => {
        seconds = Math.max(1, seconds - 1);
        setQuickSecondsLeft(seconds);
      }, 1000);

      // Guaranteed 5-second Smart AI Bot fallback so match always launches cleanly
      quickFallbackTimeoutRef.current = window.setTimeout(() => {
        if (quickResolvedRef.current) return;
        quickResolvedRef.current = true;
        clearTimers();
        destroyPeer();

        const bot = pickSmartBotProfile('medium', langRef.current, true);
        setMatchedOpponent(bot);
        setQuickSearchState('matched');
        soundEngine.playLevelUp();

        quickLaunchTimeoutRef.current = window.setTimeout(() => {
          setQuickSearchState('idle');
          launchBattle('quick-online', generateSeedCode(), bot);
        }, 1050);
      }, 5000);

      // Opportunistic real PeerJS online matchmaking slot attempt
      try {
        const slotPeer = new Peer(QUICK_SLOT_ID);
        peerRef.current = slotPeer;

        slotPeer.on('connection', (incomingConn) => {
          if (quickResolvedRef.current || roomLockedRef.current) {
            incomingConn.close();
            return;
          }
          wireConnectionHandlers(incomingConn, 'host', 'quick-online');
        });

        slotPeer.on('error', (err) => {
          if (quickResolvedRef.current) return;
          if (err.type === 'unavailable-id') {
            // Another player is already waiting in slot-1 -> connect as guest!
            destroyPeer();
            try {
              const guestPeer = new Peer();
              peerRef.current = guestPeer;
              guestPeer.on('open', () => {
                if (quickResolvedRef.current) return;
                const conn = guestPeer.connect(QUICK_SLOT_ID, { reliable: true });
                wireConnectionHandlers(conn, 'guest', 'quick-online');
              });
            } catch {
              // Silent fallback to 5s Smart AI timer
            }
          }
        });
      } catch {
        // Silent fallback to 5s Smart AI timer
      }
    },
    [buildLocalProfile, clearTimers, destroyPeer, launchBattle, wireConnectionHandlers]
  );

  /* ============================================================================
   * MODE 2: BATTLE A FRIEND (PEERJS 4-DIGIT ROOM CODE)
   * ============================================================================ */
  const handleCancelFriendRoom = useCallback(() => {
    clearTimers();
    destroyPeer();
    setHostedRoomCode(null);
    setFriendStatus('idle');
    setFriendError(null);
  }, [clearTimers, destroyPeer]);

  const handleCreateFriendRoom = useCallback(
    (cleanName: string) => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        soundEngine.playWrong();
        setPendingOfflineName(cleanName);
        setOfflineDialogOpen(true);
        return;
      }

      const limitCheck = roomActionLimiterRef.current.tryConsume();
      if (!limitCheck.allowed) {
        soundEngine.playWrong();
        const waitSec = Math.max(1, Math.ceil(limitCheck.retryAfterMs / 1000));
        setFriendStatus('error');
        setFriendError(
          langRef.current === 'bn'
            ? `অনেক দ্রুত চেষ্টা করা হয়েছে। ${waitSec} সেকেন্ড পর আবার চেষ্টা করুন।`
            : `Too many room requests. Please wait ${waitSec}s and try again.`
        );
        return;
      }

      clearTimers();
      destroyPeer();
      buildLocalProfile(cleanName);
      setFriendError(null);
      setFriendStatus('hosting');

      let attempts = 0;

      const tryHost = () => {
        attempts += 1;
        const code = generateRoomCode();
        setHostedRoomCode(code);

        try {
          const peer = new Peer(`${PEER_ROOM_PREFIX}${code}`);
          peerRef.current = peer;

          peer.on('open', () => {
            setFriendStatus('hosting');
            setHostedRoomCode(code);
          });

          peer.on('connection', (conn) => {
            // Lock active room so a 3rd party guessing the 4-digit code cannot hijack an ongoing battle
            if (roomLockedRef.current) {
              try {
                conn.close();
              } catch {
                // Ignore close error
              }
              return;
            }
            wireConnectionHandlers(conn, 'host', 'friend-p2p', code);
          });

          peer.on('error', (err) => {
            if (err.type === 'unavailable-id' && attempts < 3) {
              destroyPeer();
              tryHost();
              return;
            }
            destroyPeer();
            setHostedRoomCode(null);
            setFriendStatus('error');
            setFriendError(
              langRef.current === 'bn'
                ? 'রুম তৈরি করা যায়নি। ইন্টারনেট সংযোগ যাচাই করে আবার চেষ্টা করুন।'
                : 'Unable to open live room. Please check your connection and try again.'
            );
          });
        } catch {
          setHostedRoomCode(null);
          setFriendStatus('error');
          setFriendError(
            langRef.current === 'bn'
              ? 'রুম তৈরি করা যায়নি। আবার চেষ্টা করুন।'
              : 'Could not initialize WebRTC room. Please try again.'
          );
        }
      };

      tryHost();
    },
    [buildLocalProfile, clearTimers, destroyPeer, wireConnectionHandlers]
  );

  const handleJoinFriendRoom = useCallback(
    (code: string, cleanName: string) => {
      const cleanCode = code.replace(/\D/g, '').slice(0, 4);
      if (cleanCode.length !== 4) return;

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        soundEngine.playWrong();
        setPendingOfflineName(cleanName);
        setOfflineDialogOpen(true);
        return;
      }

      const limitCheck = roomActionLimiterRef.current.tryConsume();
      if (!limitCheck.allowed) {
        soundEngine.playWrong();
        const waitSec = Math.max(1, Math.ceil(limitCheck.retryAfterMs / 1000));
        setFriendStatus('error');
        setFriendError(
          langRef.current === 'bn'
            ? `অনেকবার কোড চেষ্টা করা হয়েছে। ${waitSec} সেকেন্ড অপেক্ষা করুন।`
            : `Too many join attempts. Please wait ${waitSec}s before trying again.`
        );
        return;
      }

      clearTimers();
      destroyPeer();
      buildLocalProfile(cleanName);
      setFriendError(null);
      setFriendStatus('joining');

      joinTimeoutRef.current = window.setTimeout(() => {
        destroyPeer();
        setFriendStatus('error');
        setFriendError(
          langRef.current === 'bn'
            ? `রুম #${cleanCode} খুঁজে পাওয়া যায়নি বা হোস্ট সংযুক্ত নেই। কোডটি যাচাই করুন।`
            : `Room #${cleanCode} not found or host is not waiting. Check the 4-digit code and retry.`
        );
      }, 10000);

      try {
        const guestPeer = new Peer();
        peerRef.current = guestPeer;

        guestPeer.on('open', () => {
          const conn = guestPeer.connect(`${PEER_ROOM_PREFIX}${cleanCode}`, {
            reliable: true,
          });
          wireConnectionHandlers(conn, 'guest', 'friend-p2p', cleanCode);
        });

        guestPeer.on('error', () => {
          if (joinTimeoutRef.current !== null) {
            window.clearTimeout(joinTimeoutRef.current);
            joinTimeoutRef.current = null;
          }
          destroyPeer();
          setFriendStatus('error');
          setFriendError(
            langRef.current === 'bn'
              ? `রুম #${cleanCode}-এ সংযোগ করা যায়নি। হোস্ট রুম চালু রেখেছেন কিনা দেখুন।`
              : `Could not connect to Room #${cleanCode}. Make sure your friend has the room open.`
          );
        });
      } catch {
        clearTimers();
        setFriendStatus('error');
        setFriendError(
          langRef.current === 'bn'
            ? 'ওয়েব সংযোগ ব্যর্থ হয়েছে। আবার চেষ্টা করুন।'
            : 'Connection failed. Please try again.'
        );
      }
    },
    [buildLocalProfile, clearTimers, destroyPeer, wireConnectionHandlers]
  );

  /* ============================================================================
   * MODE 3: DIRECT VS COMPUTER (AI)
   * ============================================================================ */
  const handleStartAIBattle = useCallback(
    (difficulty: AIDifficulty, cleanName: string) => {
      clearTimers();
      destroyPeer();
      buildLocalProfile(cleanName);
      const bot = pickSmartBotProfile(difficulty, langRef.current, false);
      launchBattle('vs-ai', generateSeedCode(), bot);
    },
    [buildLocalProfile, clearTimers, destroyPeer, launchBattle]
  );

  /* ============================================================================
   * IN-MATCH SYNC & RESULT / REMATCH HANDLERS
   * ============================================================================ */
  const handleBroadcastLocalScore = useCallback(
    (payload: {
      score: number;
      streak: number;
      roundIndex: number;
      correctCount: number;
      wrongCount: number;
    }) => {
      if (!opponent.isBot && p2pConnected) {
        sendPeerMessage({
          type: 'SCORE_UPDATE',
          ...payload,
        });
      }
    },
    [opponent.isBot, p2pConnected, sendPeerMessage]
  );

  const handleCompleteBattle = useCallback(
    (pStats: BattleFinalStats, oStats: BattleFinalStats) => {
      const resolvedOpp = remoteFinalRef.current ?? oStats;
      setPlayerFinalStats(pStats);
      if (!opponent.isBot && p2pConnected) {
        sendPeerMessage({
          type: 'MATCH_FINISH',
          score: pStats.score,
          correctCount: pStats.correctCount,
          wrongCount: pStats.wrongCount,
          maxStreak: pStats.maxStreak,
        });
      }
      setOpponentFinalStats(resolvedOpp);

      const totalAttempts = pStats.correctCount + pStats.wrongCount;
      const accuracy =
        totalAttempts > 0 ? Math.round((pStats.correctCount / totalAttempts) * 100) : 0;
      const summary = calculateBattleXpAndRank(
        pStats.score,
        resolvedOpp.score,
        pStats.maxStreak,
        accuracy
      );
      onRecordBattleResult(summary.outcome, summary.xpEarned);

      setStage('result');
    },
    [opponent.isBot, p2pConnected, sendPeerMessage, onRecordBattleResult]
  );

  const handleRematch = useCallback(() => {
    soundEngine.playTap();
    if (!opponent.isBot && p2pConnected) {
      setRematchStatus('waiting');
      sendPeerMessage({ type: 'REMATCH_REQUEST' });
      return;
    }
    launchBattle(mode, generateSeedCode(), opponent, activeRoomCode);
  }, [activeRoomCode, launchBattle, mode, opponent, p2pConnected, sendPeerMessage]);

  const handleAcceptRematch = useCallback(() => {
    soundEngine.playLevelUp();
    const nextSeed = generateSeedCode();
    antiCheatRef.current.score = 0;
    antiCheatRef.current.correctCount = 0;
    antiCheatRef.current.wrongCount = 0;
    antiCheatRef.current.maxStreak = 0;
    antiCheatRef.current.finished = false;
    sendPeerMessage({ type: 'REMATCH_ACCEPT', seed: nextSeed });
    launchBattle(mode, nextSeed, opponent, activeRoomCode);
  }, [activeRoomCode, launchBattle, mode, opponent, sendPeerMessage]);

  const handleBackToLobby = useCallback(() => {
    soundEngine.playTap();
    clearTimers();
    destroyPeer();
    setHostedRoomCode(null);
    setFriendStatus('idle');
    setFriendError(null);
    setQuickSearchState('idle');
    setMatchedOpponent(null);
    setRematchStatus('idle');
    setStage('lobby');
  }, [clearTimers, destroyPeer]);

  const handleExitAll = useCallback(() => {
    clearTimers();
    destroyPeer();
    onExitHome();
  }, [clearTimers, destroyPeer, onExitHome]);

  const initialTab: LobbyTab = initialRoomCode ? 'friend' : 'quick';

  if (stage === 'playing') {
    return (
      <MindBattleArena
        key={`${seed}-${matchKey}`}
        seed={seed}
        mode={mode}
        player={localPlayer}
        opponent={opponent}
        muted={muted}
        onToggleMute={onToggleMute}
        remoteOpponentState={remoteOpponentState}
        onBroadcastLocalScore={handleBroadcastLocalScore}
        onCompleteBattle={handleCompleteBattle}
        onExit={handleBackToLobby}
      />
    );
  }

  if (stage === 'result') {
    return (
      <MindBattleResult
        mode={mode}
        roomCode={activeRoomCode}
        player={localPlayer}
        opponent={opponent}
        playerStats={playerFinalStats}
        opponentStats={opponentFinalStats}
        p2pConnected={p2pConnected}
        rematchStatus={rematchStatus}
        onRematch={handleRematch}
        onAcceptRematch={handleAcceptRematch}
        onBackToLobby={handleBackToLobby}
        onExitHome={handleExitAll}
      />
    );
  }

  return (
    <>
      <MindBattleLobby
        playerName={playerName}
        playerAvatarId={playerAvatarId}
        playerPhotoUrl={playerPhotoUrl}
        onSavePlayerName={onSavePlayerName}
        muted={muted}
        onToggleMute={onToggleMute}
        initialTab={initialTab}
        initialJoinCode={initialRoomCode ?? ''}
        quickSearchState={quickSearchState}
        quickSecondsLeft={quickSecondsLeft}
        matchedOpponent={matchedOpponent}
        onStartQuickSearch={handleStartQuickSearch}
        onCancelQuickSearch={handleCancelQuickSearch}
        hostedRoomCode={hostedRoomCode}
        friendStatus={friendStatus}
        friendError={friendError}
        onCreateFriendRoom={handleCreateFriendRoom}
        onJoinFriendRoom={handleJoinFriendRoom}
        onCancelFriendRoom={handleCancelFriendRoom}
        onStartAIBattle={handleStartAIBattle}
        onBack={handleExitAll}
      />
      {offlineDialogOpen && (
        <OfflineMultiplayerDialog
          onClose={() => setOfflineDialogOpen(false)}
          onPlayAIBattle={() => handleStartAIBattle('medium', pendingOfflineName || playerName)}
          onPlayOfflineMock={onOpenExamArena}
          onPlaySoloDrills={handleExitAll}
        />
      )}
    </>
  );
};
