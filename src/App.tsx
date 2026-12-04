/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdBannerSlot } from './components/AdBannerSlot';
import { BattleSummaryModal } from './components/BattleSummaryModal';
import { ChallengeIntroScreen } from './components/ChallengeIntroScreen';
import { ChallengeModal } from './components/ChallengeModal';
import { ExamArenaFlow, ExamArenaStage } from './components/ExamArenaFlow';
import { GameArena } from './components/GameArena';
import { HomeDashboard } from './components/HomeDashboard';
import { HowToPlayModal } from './components/HowToPlayModal';
import { LegalModal, LegalModalPage } from './components/LegalModal';
import { LevelUpRewardModal } from './components/LevelUpRewardModal';
import { MindBattleFlow, MindBattleStage } from './components/MindBattleFlow';
import { NativeBottomNav, NativeNavTab } from './components/NativeBottomNav';
import { NativeSplashScreen } from './components/NativeSplashScreen';
import { PlayerProfileModal, ProfileModalTab } from './components/PlayerProfileModal';
import { ProfileAnalyticsView } from './components/ProfileAnalyticsView';
import { SummaryModal } from './components/SummaryModal';
import { LanguageProvider } from './context/LanguageContext';
import {
  BattleSummaryData,
  GAME_LIST,
  GameId,
  GamePhase,
  Language,
  PlayerProfileState,
  RoundComparison,
  RoundMetrics,
  SessionMode,
  StorageState,
} from './types/game';
import { computeCognitiveAnalytics } from './utils/analytics';
import { parseBattleRoomFromQuery } from './utils/battleEngine';
import {
  ExamBattleSeedPayload,
  ExamChallengePayload,
  parseExamBattleSeedFromQuery,
  parseExamChallengeFromQuery,
  parseExamRoomFromQuery,
} from './utils/examBank';
import {
  PlayerLevelInfo,
  UnlockableRewardItem,
  computePlayerLevelInfo,
  getEffectivePlayerXp,
  getNewlyUnlockedRewards,
  getResolvedDisplayName,
  getResolvedPlayerTitle,
} from './utils/profile';
import {
  BattleResultReplyPayload,
  ChallengePayload,
  generateSeedCode,
  parseChallengeFromQuery,
  parseResultReplyFromQuery,
} from './utils/rng';
import { soundEngine } from './utils/sound';
import {
  createEmptyExamStats,
  getTodayRecord,
  loadPlayerData,
  recordBattleOutcome,
  recordExamOutcome,
  recordRoundOutcome,
  saveStorageState,
} from './utils/storage';

function clearUrlChallengeQuery(): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  } catch {
    // Ignore history API restrictions in sandboxed iframes
  }
}

function buildReplyBattleSummary(reply: BattleResultReplyPayload): BattleSummaryData {
  return {
    mode: 'RESULT_REPLY',
    gameId: reply.gameId,
    seed: reply.seed,
    player1: {
      name: reply.player1Name,
      score: reply.player1Score,
      accuracy: reply.player1Accuracy,
      reactionMs: reply.player1ReactionMs,
      maxLevel: reply.player1Level,
    },
    player2: {
      name: reply.player2Name,
      score: reply.player2Score,
      accuracy: reply.player2Accuracy,
      reactionMs: reply.player2ReactionMs,
      maxLevel: reply.player2Level,
    },
    viewerSide: 1,
  };
}

export default function App() {
  const [storage, setStorage] = useState<StorageState>(() => {
    const loaded = loadPlayerData();
    soundEngine.setMuted(loaded.muted);
    soundEngine.setVibrationEnabled(loaded.vibrationEnabled ?? true);
    return loaded;
  });

  const initialExamRoomCode = useMemo<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return parseExamRoomFromQuery(window.location.search);
  }, []);

  const initialExamBattleSeed = useMemo<ExamBattleSeedPayload | null>(() => {
    if (typeof window === 'undefined' || initialExamRoomCode) return null;
    return parseExamBattleSeedFromQuery(window.location.search);
  }, [initialExamRoomCode]);

  const initialExamChallenge = useMemo<ExamChallengePayload | null>(() => {
    if (typeof window === 'undefined' || initialExamRoomCode || initialExamBattleSeed) return null;
    return parseExamChallengeFromQuery(window.location.search);
  }, [initialExamRoomCode, initialExamBattleSeed]);

  const hasInitialExamDeepLink = Boolean(
    initialExamRoomCode || initialExamBattleSeed || initialExamChallenge
  );

  const initialBattleRoom = useMemo<string | null>(() => {
    if (typeof window === 'undefined' || hasInitialExamDeepLink) return null;
    return parseBattleRoomFromQuery(window.location.search);
  }, [hasInitialExamDeepLink]);

  const initialResultReply = useMemo<BattleResultReplyPayload | null>(() => {
    if (typeof window === 'undefined' || hasInitialExamDeepLink || initialBattleRoom) return null;
    return parseResultReplyFromQuery(window.location.search);
  }, [hasInitialExamDeepLink, initialBattleRoom]);

  const initialChallenge = useMemo<ChallengePayload | null>(() => {
    if (
      typeof window === 'undefined' ||
      hasInitialExamDeepLink ||
      initialBattleRoom ||
      initialResultReply
    ) {
      return null;
    }
    return parseChallengeFromQuery(window.location.search);
  }, [hasInitialExamDeepLink, initialBattleRoom, initialResultReply]);

  const [phase, setPhase] = useState<GamePhase>(() => {
    if (hasInitialExamDeepLink) return 'EXAM_ARENA';
    if (initialBattleRoom) return 'MIND_BATTLE';
    if (initialResultReply) return 'BATTLE_SUMMARY';
    if (initialChallenge) return 'CHALLENGE_INTRO';
    return 'HOME';
  });
  const [mindBattleRoomCode, setMindBattleRoomCode] = useState<string | null>(initialBattleRoom);
  const [mindBattleStage, setMindBattleStage] = useState<MindBattleStage>('lobby');
  const [examChallenge, setExamChallenge] = useState<ExamChallengePayload | null>(
    initialExamChallenge
  );
  const [examRoomCode, setExamRoomCode] = useState<string | null>(initialExamRoomCode);
  const [examBattleSeed, setExamBattleSeed] = useState<ExamBattleSeedPayload | null>(
    initialExamBattleSeed
  );
  const [examArenaStage, setExamArenaStage] = useState<ExamArenaStage>('lobby');
  const [activeGameId, setActiveGameId] = useState<GameId>(
    () => initialResultReply?.gameId ?? initialChallenge?.gameId ?? 'pattern-matrix'
  );
  const [activeSeed, setActiveSeed] = useState<string>(
    () => initialResultReply?.seed ?? initialChallenge?.seed ?? generateSeedCode()
  );
  const [activeStartLevel, setActiveStartLevel] = useState<number>(1);
  const [sessionMode, setSessionMode] = useState<SessionMode>(() =>
    initialChallenge
      ? {
          type: 'VS_LINK',
          playerName: '',
          opponentName: initialChallenge.challengerName,
          targetScore: initialChallenge.targetScore,
          opponentAccuracy: initialChallenge.challengerAccuracy,
          opponentReactionMs: initialChallenge.challengerReactionMs,
          opponentLevel: initialChallenge.challengerLevel,
        }
      : { type: 'SOLO' }
  );

  const [sessionKey, setSessionKey] = useState<number>(0);
  const [lastComparison, setLastComparison] = useState<RoundComparison | null>(null);
  const [battleSummary, setBattleSummary] = useState<BattleSummaryData | null>(() =>
    initialResultReply ? buildReplyBattleSummary(initialResultReply) : null
  );
  const [challengeModalOpen, setChallengeModalOpen] = useState<boolean>(false);
  const [challengeModalRound, setChallengeModalRound] = useState<RoundMetrics | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState<boolean>(false);
  const [profileModalInitialTab, setProfileModalInitialTab] =
    useState<ProfileModalTab>('overview');
  const [levelUpCelebration, setLevelUpCelebration] = useState<{
    levelInfo: PlayerLevelInfo;
    unlockedRewards: UnlockableRewardItem[];
  } | null>(null);
  const [helpGameId, setHelpGameId] = useState<GameId | null>(null);
  const [legalPage, setLegalPage] = useState<LegalModalPage | null>(null);
  const [reviveUsed, setReviveUsed] = useState<boolean>(false);
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [backExitToastVisible, setBackExitToastVisible] = useState<boolean>(false);
  const allowExitRef = useRef<boolean>(false);
  const lastBackPressRef = useRef<number>(0);
  const exitToastTimerRef = useRef<number | null>(null);
  const prevPhaseRef = useRef<GamePhase>(phase);

  const helpGame = useMemo(
    () => (helpGameId ? GAME_LIST.find((g) => g.id === helpGameId) ?? null : null),
    [helpGameId]
  );

  const activeGame = useMemo(
    () => GAME_LIST.find((g) => g.id === activeGameId) ?? GAME_LIST[0],
    [activeGameId]
  );

  const todayRecord = useMemo(() => getTodayRecord(storage), [storage]);
  const analytics = useMemo(() => computeCognitiveAnalytics(storage), [storage]);
  const resolvedPlayerName = useMemo(() => getResolvedDisplayName(storage), [storage]);
  const playerLevelInfo = useMemo(
    () => computePlayerLevelInfo(getEffectivePlayerXp(storage)),
    [storage]
  );
  const resolvedBattleTitle = useMemo(
    () => getResolvedPlayerTitle(storage.profile.selectedTitleId, playerLevelInfo, storage.language),
    [storage.profile.selectedTitleId, playerLevelInfo, storage.language]
  );

  const handleSavePlayerName = useCallback((name: string) => {
    const trimmed = name.trim().slice(0, 24);
    setStorage((prev) => {
      const nextName = trimmed || prev.profile.guestId;
      if (prev.playerName === nextName) return prev;
      const next = { ...prev, playerName: nextName };
      saveStorageState(next);
      return next;
    });
  }, []);

  const handleUpdatePlayerProfile = useCallback(
    (nextName: string, nextProfile: PlayerProfileState) => {
      const cleanName = nextName.trim().slice(0, 24) || nextProfile.guestId;
      setStorage((prev) => {
        const next: StorageState = {
          ...prev,
          playerName: cleanName,
          profile: nextProfile,
        };
        saveStorageState(next);
        return next;
      });
    },
    []
  );

  const handleRecordBattleResult = useCallback(
    (outcome: 'win' | 'loss' | 'draw', xpEarned: number) => {
      setStorage((prev) => {
        const prevLevel = computePlayerLevelInfo(getEffectivePlayerXp(prev)).level;
        const nextRaw = recordBattleOutcome(prev, outcome, xpEarned);
        const nextLevelInfo = computePlayerLevelInfo(getEffectivePlayerXp(nextRaw));
        if (nextLevelInfo.level > prevLevel) {
          const unlockedRewards = getNewlyUnlockedRewards(prevLevel, nextLevelInfo.level);
          const withCelebrated: StorageState = {
            ...nextRaw,
            profile: {
              ...nextRaw.profile,
              lastCelebratedLevel: nextLevelInfo.level,
            },
          };
          saveStorageState(withCelebrated);
          setLevelUpCelebration({ levelInfo: nextLevelInfo, unlockedRewards });
          return withCelebrated;
        }
        return nextRaw;
      });
    },
    []
  );

  const handleRecordExamResult = useCallback(
    (result: {
      score: number;
      correctCount: number;
      answeredCount: number;
      accuracy: number;
      xpEarned: number;
      examId: string;
      isFullMock: boolean;
    }) => {
      setStorage((prev) => {
        const prevLevel = computePlayerLevelInfo(getEffectivePlayerXp(prev)).level;
        const nextRaw = recordExamOutcome(prev, result);
        const nextLevelInfo = computePlayerLevelInfo(getEffectivePlayerXp(nextRaw));
        if (nextLevelInfo.level > prevLevel) {
          const unlockedRewards = getNewlyUnlockedRewards(prevLevel, nextLevelInfo.level);
          const withCelebrated: StorageState = {
            ...nextRaw,
            profile: {
              ...nextRaw.profile,
              lastCelebratedLevel: nextLevelInfo.level,
            },
          };
          saveStorageState(withCelebrated);
          setLevelUpCelebration({ levelInfo: nextLevelInfo, unlockedRewards });
          return withCelebrated;
        }
        return nextRaw;
      });
    },
    []
  );

  const handleEquipCelebratedRewards = useCallback((rewards: UnlockableRewardItem[]) => {
    setStorage((prev) => {
      const nextProfile: PlayerProfileState = { ...prev.profile };
      for (const item of rewards) {
        if (item.kind === 'theme' && item.themeId) {
          nextProfile.equippedThemeId = item.themeId;
        } else if (item.kind === 'frame' && item.frameId) {
          nextProfile.equippedFrameId = item.frameId;
          if (item.titleId) nextProfile.selectedTitleId = item.titleId;
        } else if (item.kind === 'title' && item.titleId) {
          nextProfile.selectedTitleId = item.titleId;
        } else if (item.kind === 'avatars' && item.avatarIds?.[0]) {
          nextProfile.avatarId = item.avatarIds[0];
        } else if (item.kind === 'toggle') {
          nextProfile.hardcoreSuddenDeath = true;
        }
      }
      const nextState: StorageState = { ...prev, profile: nextProfile };
      saveStorageState(nextState);
      return nextState;
    });
    setLevelUpCelebration(null);
  }, []);

  const handleRestoreProgress = useCallback((restoredState: StorageState) => {
    soundEngine.setMuted(restoredState.muted);
    soundEngine.setVibrationEnabled(restoredState.vibrationEnabled ?? true);
    saveStorageState(restoredState);
    setStorage(restoredState);
    if (!restoredState.muted) {
      soundEngine.playLevelUp();
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    setStorage((prev) => {
      const nextMuted = !prev.muted;
      soundEngine.setMuted(nextMuted);
      const nextState: StorageState = { ...prev, muted: nextMuted };
      saveStorageState(nextState);
      if (!nextMuted) {
        soundEngine.playTap();
      }
      return nextState;
    });
  }, []);

  const handleToggleVibration = useCallback(() => {
    setStorage((prev) => {
      const nextEnabled = !(prev.vibrationEnabled ?? true);
      soundEngine.setVibrationEnabled(nextEnabled);
      const nextState: StorageState = { ...prev, vibrationEnabled: nextEnabled };
      saveStorageState(nextState);
      if (nextEnabled) {
        soundEngine.vibrate(25);
      }
      return nextState;
    });
  }, []);

  const handleSetLanguage = useCallback((lang: Language) => {
    soundEngine.playTap();
    setStorage((prev) => {
      if (prev.language === lang) return prev;
      const nextState: StorageState = { ...prev, language: lang };
      saveStorageState(nextState);
      return nextState;
    });
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = storage.language;
      document.documentElement.dataset.lumenTheme =
        storage.profile.equippedThemeId || 'classic-cyan';
    }
  }, [storage.language, storage.profile.equippedThemeId]);

  const handleToggleAutoAdvance = useCallback(() => {
    setStorage((prev) => {
      const nextState: StorageState = { ...prev, autoAdvance: !prev.autoAdvance };
      saveStorageState(nextState);
      return nextState;
    });
  }, []);

  const handleStartSoloGame = useCallback((gameId: GameId, startLevel = 1) => {
    soundEngine.playTap();
    setActiveGameId(gameId);
    setActiveStartLevel(Math.max(1, startLevel));
    setActiveSeed(generateSeedCode());
    setSessionMode({ type: 'SOLO' });
    setReviveUsed(false);
    setLastComparison(null);
    setBattleSummary(null);
    setSessionKey((k) => k + 1);
    setPhase('PLAYING');
  }, []);

  const handleContinueSameGame = useCallback((nextLevel: number) => {
    soundEngine.playTap();
    setActiveStartLevel(Math.max(1, nextLevel));
    setActiveSeed(generateSeedCode());
    setSessionMode((prev) => (prev.type === 'SEEDED_CREATE' ? { type: 'SOLO' } : prev));
    setReviveUsed(false);
    setLastComparison(null);
    setBattleSummary(null);
    setSessionKey((k) => k + 1);
    setPhase('PLAYING');
  }, []);

  const handleReviveCurrentLevel = useCallback((reviveLevel: number) => {
    soundEngine.playLevelUp();
    setActiveStartLevel(Math.max(1, reviveLevel));
    setActiveSeed(generateSeedCode());
    setSessionMode((prev) => (prev.type === 'SEEDED_CREATE' ? { type: 'SOLO' } : prev));
    setReviveUsed(true);
    setLastComparison(null);
    setBattleSummary(null);
    setSessionKey((k) => k + 1);
    setPhase('PLAYING');
  }, []);

  const handleStartSeededChallengeCreation = useCallback(
    (gameId: GameId, playerName: string) => {
      soundEngine.playTap();
      handleSavePlayerName(playerName);
      setChallengeModalOpen(false);
      setChallengeModalRound(null);
      setActiveGameId(gameId);
      setActiveStartLevel(1);
      setActiveSeed(generateSeedCode());
      setSessionMode({ type: 'SEEDED_CREATE', playerName });
      setReviveUsed(false);
      setLastComparison(null);
      setBattleSummary(null);
      setSessionKey((k) => k + 1);
      setPhase('PLAYING');
    },
    [handleSavePlayerName]
  );

  const handleStartPassPlay = useCallback(
    (gameId: GameId, player1Name: string, player2Name: string) => {
      soundEngine.playTap();
      handleSavePlayerName(player1Name);
      setChallengeModalOpen(false);
      setChallengeModalRound(null);
      setActiveGameId(gameId);
      setActiveStartLevel(1);
      setActiveSeed(generateSeedCode());
      setSessionMode({
        type: 'PASS_PLAY',
        player1Name,
        player2Name,
        activePlayer: 1,
      });
      setLastComparison(null);
      setBattleSummary(null);
      setPhase('PASS_PLAY_HANDOFF');
    },
    [handleSavePlayerName]
  );

  const handleAcceptLinkChallenge = useCallback((payload: ChallengePayload) => {
    soundEngine.playTap();
    setChallengeModalOpen(false);
    setChallengeModalRound(null);
    setActiveGameId(payload.gameId);
    setActiveStartLevel(1);
    setActiveSeed(payload.seed);
    setSessionMode({
      type: 'VS_LINK',
      playerName: '',
      opponentName: payload.challengerName,
      targetScore: payload.targetScore,
      opponentAccuracy: payload.challengerAccuracy,
      opponentReactionMs: payload.challengerReactionMs,
      opponentLevel: payload.challengerLevel,
    });
    setLastComparison(null);
    setBattleSummary(null);
    setPhase('CHALLENGE_INTRO');
  }, []);

  const handleOpenResultReply = useCallback((payload: BattleResultReplyPayload) => {
    soundEngine.playTap();
    setChallengeModalOpen(false);
    setChallengeModalRound(null);
    setActiveGameId(payload.gameId);
    setActiveSeed(payload.seed);
    setLastComparison(null);
    setBattleSummary(buildReplyBattleSummary(payload));
    setPhase('BATTLE_SUMMARY');
  }, []);

  const handleRestartCurrent = useCallback(() => {
    soundEngine.playTap();
    setReviveUsed(false);
    setLastComparison(null);
    setBattleSummary(null);

    if (sessionMode.type === 'SOLO' || sessionMode.type === 'SEEDED_CREATE') {
      setActiveStartLevel(1);
      setActiveSeed(generateSeedCode());
      setSessionKey((k) => k + 1);
      setPhase('PLAYING');
      return;
    }

    if (sessionMode.type === 'VS_LINK') {
      // Mid-game pause restart retries the same seeded challenge
      setActiveStartLevel(1);
      setSessionKey((k) => k + 1);
      setPhase('PLAYING');
      return;
    }

    setActiveStartLevel(1);
    setActiveSeed(generateSeedCode());
    setSessionMode({
      type: 'PASS_PLAY',
      player1Name: sessionMode.player1Name,
      player2Name: sessionMode.player2Name,
      activePlayer: 1,
    });
    setPhase('PASS_PLAY_HANDOFF');
  }, [sessionMode]);

  /**
   * Fresh seeded rematch from the Battle Result screen:
   * - Pass & Play: starts a new shared-seed 1v1 match back at Player 1
   * - Online VS / Result Reply: starts a fresh seeded round so the player can immediately send a new challenge link
   */
  const handleBattleRematch = useCallback(() => {
    soundEngine.playTap();
    clearUrlChallengeQuery();
    setLastComparison(null);

    if (battleSummary?.mode === 'PASS_PLAY') {
      const p1 = battleSummary.player1.name;
      const p2 = battleSummary.player2.name;
      setBattleSummary(null);
      setActiveStartLevel(1);
      setActiveSeed(generateSeedCode());
      setSessionMode({
        type: 'PASS_PLAY',
        player1Name: p1,
        player2Name: p2,
        activePlayer: 1,
      });
      setPhase('PASS_PLAY_HANDOFF');
      return;
    }

    const myName =
      battleSummary?.viewerSide === 1
        ? battleSummary.player1.name
        : battleSummary?.viewerSide === 2
          ? battleSummary.player2.name
          : storage.playerName || 'Player 1';

    setBattleSummary(null);
    setActiveStartLevel(1);
    setActiveSeed(generateSeedCode());
    setSessionMode({ type: 'SEEDED_CREATE', playerName: myName });
    setSessionKey((k) => k + 1);
    setPhase('PLAYING');
  }, [battleSummary, storage.playerName]);

  const handleExitToDashboard = useCallback(() => {
    soundEngine.playTap();
    clearUrlChallengeQuery();
    setChallengeModalOpen(false);
    setChallengeModalRound(null);
    setMindBattleRoomCode(null);
    setMindBattleStage('lobby');
    setExamChallenge(null);
    setExamRoomCode(null);
    setExamBattleSeed(null);
    setExamArenaStage('lobby');
    setActiveStartLevel(1);
    setSessionMode({ type: 'SOLO' });
    setPhase('HOME');
  }, []);

  const handleCompleteRound = useCallback(
    (metrics: RoundMetrics) => {
      if (sessionMode.type === 'PASS_PLAY') {
        if (sessionMode.activePlayer === 1) {
          setSessionMode({
            ...sessionMode,
            activePlayer: 2,
            player1Result: metrics,
          });
          setPhase('PASS_PLAY_HANDOFF');
          return;
        }

        const p1 = sessionMode.player1Result;
        setBattleSummary({
          mode: 'PASS_PLAY',
          gameId: metrics.gameId,
          seed: metrics.seed,
          player1: {
            name: sessionMode.player1Name,
            score: p1?.score ?? 0,
            accuracy: p1?.accuracy,
            reactionMs: p1?.avgReactionMs || undefined,
            maxLevel: p1?.maxLevel,
          },
          player2: {
            name: sessionMode.player2Name,
            score: metrics.score,
            accuracy: metrics.accuracy,
            reactionMs: metrics.avgReactionMs || undefined,
            maxLevel: metrics.maxLevel,
          },
          viewerSide: 'BOTH',
        });
        setPhase('BATTLE_SUMMARY');
        return;
      }

      const prevLevel = computePlayerLevelInfo(getEffectivePlayerXp(storage)).level;
      const { nextState: rawNextState, comparison } = recordRoundOutcome(storage, metrics);
      const nextLevelInfo = computePlayerLevelInfo(getEffectivePlayerXp(rawNextState));

      let finalNextState = rawNextState;
      if (nextLevelInfo.level > prevLevel) {
        const unlockedRewards = getNewlyUnlockedRewards(prevLevel, nextLevelInfo.level);
        finalNextState = {
          ...rawNextState,
          profile: {
            ...rawNextState.profile,
            lastCelebratedLevel: nextLevelInfo.level,
          },
        };
        saveStorageState(finalNextState);
        setLevelUpCelebration({ levelInfo: nextLevelInfo, unlockedRewards });
      }

      setStorage(finalNextState);
      setLastComparison(comparison);

      if (sessionMode.type === 'VS_LINK') {
        setBattleSummary({
          mode: 'VS_LINK',
          gameId: metrics.gameId,
          seed: metrics.seed,
          player1: {
            name: sessionMode.opponentName,
            score: sessionMode.targetScore,
            accuracy: sessionMode.opponentAccuracy,
            reactionMs: sessionMode.opponentReactionMs,
            maxLevel: sessionMode.opponentLevel,
          },
          player2: {
            name: sessionMode.playerName || storage.playerName || 'You',
            score: metrics.score,
            accuracy: metrics.accuracy,
            reactionMs: metrics.avgReactionMs || undefined,
            maxLevel: metrics.maxLevel,
          },
          viewerSide: 2,
          dailyComparison: comparison,
        });
        setPhase('BATTLE_SUMMARY');
        return;
      }

      setPhase('SUMMARY');
    },
    [sessionMode, storage]
  );

  const navStateRef = useRef({
    phase,
    profileModalOpen,
    challengeModalOpen,
    helpGameId,
    legalPage,
    levelUpCelebration,
  });

  useEffect(() => {
    navStateRef.current = {
      phase,
      profileModalOpen,
      challengeModalOpen,
      helpGameId,
      legalPage,
      levelUpCelebration,
    };
  }, [
    phase,
    profileModalOpen,
    challengeModalOpen,
    helpGameId,
    legalPage,
    levelUpCelebration,
  ]);

  // Disable right-click and long-press browser context menus on UI elements, cards, images, and game boards
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
    };
    document.addEventListener('contextmenu', handleContextMenu);
    return () => document.removeEventListener('contextmenu', handleContextMenu);
  }, []);

  // Push history state when entering a sub-view so Android hardware/gesture Back navigates cleanly
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (prevPhaseRef.current === 'HOME' && phase !== 'HOME') {
      try {
        window.history.pushState({ lumenGuard: true, lumenView: phase }, '');
      } catch {
        // Ignore history restrictions in sandboxed environments
      }
    }
    prevPhaseRef.current = phase;
  }, [phase]);

  // Intercept Android hardware / gesture Back button (popstate):
  // - Closes modals -> Pauses active game -> Returns to Home -> Double-back toast to exit on Home
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const pushSentinelState = () => {
      try {
        window.history.pushState({ lumenGuard: true }, '');
      } catch {
        // Ignore history API restrictions in sandboxed preview contexts
      }
    };

    if (!window.history.state?.lumenGuard) {
      pushSentinelState();
    }

    const handlePopState = () => {
      if (allowExitRef.current) return;

      const current = navStateRef.current;

      if (current.legalPage) {
        pushSentinelState();
        setLegalPage(null);
        return;
      }
      if (current.helpGameId) {
        pushSentinelState();
        setHelpGameId(null);
        return;
      }
      if (current.levelUpCelebration) {
        pushSentinelState();
        setLevelUpCelebration(null);
        return;
      }
      if (current.profileModalOpen) {
        pushSentinelState();
        setProfileModalOpen(false);
        return;
      }
      if (current.challengeModalOpen) {
        pushSentinelState();
        setChallengeModalOpen(false);
        return;
      }
      if (current.phase === 'PLAYING') {
        pushSentinelState();
        setPhase('PAUSED');
        return;
      }
      if (current.phase !== 'HOME') {
        pushSentinelState();
        handleExitToDashboard();
        return;
      }

      // Already on Home: native Android double-back press to exit
      const now = Date.now();
      if (now - lastBackPressRef.current < 2200) {
        if (exitToastTimerRef.current !== null) {
          window.clearTimeout(exitToastTimerRef.current);
          exitToastTimerRef.current = null;
        }
        setBackExitToastVisible(false);
        allowExitRef.current = true;
        try {
          window.close();
        } catch {
          // Ignore close restrictions
        }
        try {
          window.history.go(-2);
        } catch {
          // Fallback no-op
        }
        return;
      }

      lastBackPressRef.current = now;
      pushSentinelState();
      soundEngine.vibrate(25);
      setBackExitToastVisible(true);
      if (exitToastTimerRef.current !== null) {
        window.clearTimeout(exitToastTimerRef.current);
      }
      exitToastTimerRef.current = window.setTimeout(() => {
        setBackExitToastVisible(false);
        exitToastTimerRef.current = null;
      }, 2200);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (exitToastTimerRef.current !== null) {
        window.clearTimeout(exitToastTimerRef.current);
      }
    };
  }, [handleExitToDashboard]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if (isTextInput) return;

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        handleToggleMute();
        return;
      }

      if (e.key === 'Escape') {
        if (legalPage) {
          e.preventDefault();
          setLegalPage(null);
          return;
        }
        if (helpGameId) {
          e.preventDefault();
          setHelpGameId(null);
          return;
        }
        if (profileModalOpen) {
          e.preventDefault();
          setProfileModalOpen(false);
          return;
        }
        if (challengeModalOpen) {
          e.preventDefault();
          setChallengeModalOpen(false);
          return;
        }
        if (
          phase === 'PROFILE' ||
          (phase === 'MIND_BATTLE' && mindBattleStage === 'lobby') ||
          (phase === 'EXAM_ARENA' && examArenaStage === 'lobby')
        ) {
          e.preventDefault();
          handleExitToDashboard();
          return;
        }
        if (phase === 'PLAYING') {
          e.preventDefault();
          setPhase('PAUSED');
        } else if (phase === 'PAUSED') {
          e.preventDefault();
          setPhase('PLAYING');
        }
        return;
      }

      const isButtonFocused = target && target.tagName === 'BUTTON';
      if (
        phase === 'HOME' &&
        !showSplash &&
        !profileModalOpen &&
        !challengeModalOpen &&
        !helpGameId &&
        !legalPage &&
        !isButtonFocused &&
        (e.key === 'Enter' || e.key === ' ')
      ) {
        e.preventDefault();
        const recommended =
          GAME_LIST.find((g) => !todayRecord.domains[g.id]) ?? GAME_LIST[0];
        handleStartSoloGame(recommended.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    showSplash,
    mindBattleStage,
    examArenaStage,
    profileModalOpen,
    challengeModalOpen,
    helpGameId,
    legalPage,
    todayRecord,
    handleToggleMute,
    handleStartSoloGame,
    handleExitToDashboard,
  ]);

  const handleOpenMindBattleLobby = useCallback(() => {
    clearUrlChallengeQuery();
    setProfileModalOpen(false);
    setChallengeModalOpen(false);
    setHelpGameId(null);
    setMindBattleRoomCode(null);
    setMindBattleStage('lobby');
    setPhase('MIND_BATTLE');
  }, []);

  const handleOpenExamArenaLobby = useCallback(() => {
    clearUrlChallengeQuery();
    setProfileModalOpen(false);
    setChallengeModalOpen(false);
    setHelpGameId(null);
    setExamChallenge(null);
    setExamRoomCode(null);
    setExamBattleSeed(null);
    setExamArenaStage('lobby');
    setPhase('EXAM_ARENA');
  }, []);

  const handleSelectBottomTab = useCallback(
    (tab: NativeNavTab) => {
      if (tab === 'home') {
        handleExitToDashboard();
        return;
      }
      if (tab === 'battle') {
        handleOpenMindBattleLobby();
        return;
      }
      if (tab === 'exams') {
        handleOpenExamArenaLobby();
        return;
      }
      if (tab === 'profile') {
        setProfileModalOpen(false);
        setChallengeModalOpen(false);
        setHelpGameId(null);
        setPhase('PROFILE');
      }
    },
    [handleExitToDashboard, handleOpenMindBattleLobby, handleOpenExamArenaLobby]
  );

  const showNativeBottomNav =
    phase === 'HOME' ||
    phase === 'PROFILE' ||
    phase === 'SUMMARY' ||
    phase === 'BATTLE_SUMMARY' ||
    (phase === 'MIND_BATTLE' && mindBattleStage !== 'playing') ||
    (phase === 'EXAM_ARENA' && examArenaStage !== 'playing');

  const activeBottomTab: NativeNavTab =
    phase === 'MIND_BATTLE'
      ? 'battle'
      : phase === 'EXAM_ARENA'
        ? 'exams'
        : phase === 'PROFILE'
          ? 'profile'
          : 'home';

  const activePlayerLabel = useMemo(() => {
    if (sessionMode.type === 'PASS_PLAY') {
      return sessionMode.activePlayer === 1
        ? sessionMode.player1Name
        : sessionMode.player2Name;
    }
    return undefined;
  }, [sessionMode]);

  const vsTarget = useMemo(() => {
    if (sessionMode.type === 'VS_LINK') {
      return {
        opponentName: sessionMode.opponentName,
        targetScore: sessionMode.targetScore,
      };
    }
    if (
      sessionMode.type === 'PASS_PLAY' &&
      sessionMode.activePlayer === 2 &&
      sessionMode.player1Result
    ) {
      return {
        opponentName: sessionMode.player1Name,
        targetScore: sessionMode.player1Result.score,
      };
    }
    return null;
  }, [sessionMode]);

  return (
    <LanguageProvider lang={storage.language} setLang={handleSetLanguage}>
    <div className="min-h-[100dvh] w-full overflow-x-clip bg-[#080C14] text-slate-100">
      {phase === 'HOME' && (
        <HomeDashboard
          stats={storage.stats}
          todayRecord={todayRecord}
          brainIndex={analytics.brainIndex}
          rankTitle={analytics.rank.title}
          playerName={resolvedPlayerName}
          playerProfile={storage.profile}
          playerLevelInfo={playerLevelInfo}
          examStats={storage.examStats ?? createEmptyExamStats()}
          muted={storage.muted}
          vibrationEnabled={storage.vibrationEnabled ?? true}
          onToggleMute={handleToggleMute}
          onToggleVibration={handleToggleVibration}
          onStartGame={(id) => handleStartSoloGame(id, 1)}
          onOpenMindBattle={() => {
            soundEngine.playTap();
            handleOpenMindBattleLobby();
          }}
          onOpenExamArena={() => {
            soundEngine.playTap();
            handleOpenExamArenaLobby();
          }}
          onOpenChallenge={() => {
            soundEngine.playTap();
            setChallengeModalRound(null);
            setChallengeModalOpen(true);
          }}
          onOpenProfileModal={() => {
            soundEngine.playTap();
            setProfileModalInitialTab('overview');
            setProfileModalOpen(true);
          }}
          onOpenProfile={() => {
            soundEngine.playTap();
            setPhase('PROFILE');
          }}
          onOpenHelp={(gameId) => {
            soundEngine.playTap();
            setHelpGameId(gameId);
          }}
          onOpenLegal={(page) => {
            soundEngine.playTap();
            setLegalPage(page);
          }}
        />
      )}

      {phase === 'EXAM_ARENA' && (
        <ExamArenaFlow
          playerName={resolvedPlayerName}
          examStats={storage.examStats ?? createEmptyExamStats()}
          muted={storage.muted}
          initialChallenge={examChallenge}
          initialRoomCode={examRoomCode}
          initialBattleSeed={examBattleSeed}
          onToggleMute={handleToggleMute}
          onStageChange={setExamArenaStage}
          onCompleteExam={handleRecordExamResult}
          onOpenMindBattle={handleOpenMindBattleLobby}
          onExitHome={handleExitToDashboard}
        />
      )}

      {phase === 'MIND_BATTLE' && (
        <MindBattleFlow
          playerName={resolvedPlayerName}
          playerAvatarId={storage.profile.avatarId}
          playerPhotoUrl={storage.profile.photoUrl}
          rankLabel={resolvedBattleTitle.label}
          muted={storage.muted}
          initialRoomCode={mindBattleRoomCode}
          onSavePlayerName={handleSavePlayerName}
          onRecordBattleResult={handleRecordBattleResult}
          onToggleMute={handleToggleMute}
          onStageChange={setMindBattleStage}
          onOpenExamArena={handleOpenExamArenaLobby}
          onExitHome={handleExitToDashboard}
        />
      )}

      {phase === 'PROFILE' && (
        <ProfileAnalyticsView
          storage={storage}
          muted={storage.muted}
          vibrationEnabled={storage.vibrationEnabled ?? true}
          onToggleMute={handleToggleMute}
          onToggleVibration={handleToggleVibration}
          onSavePlayerName={handleSavePlayerName}
          onOpenProfileModal={() => {
            soundEngine.playTap();
            setProfileModalOpen(true);
          }}
          onRestoreProgress={handleRestoreProgress}
          onStartGame={(id) => handleStartSoloGame(id, 1)}
          onOpenLegal={(page) => {
            soundEngine.playTap();
            setLegalPage(page);
          }}
          onBack={handleExitToDashboard}
        />
      )}

      {phase === 'CHALLENGE_INTRO' && sessionMode.type === 'VS_LINK' && (
        <ChallengeIntroScreen
          mode="VS_LINK"
          game={activeGame}
          seed={activeSeed}
          activePlayerName={storage.playerName || 'You'}
          opponentName={sessionMode.opponentName}
          targetScore={sessionMode.targetScore}
          allowEditPlayerName
          onStart={(chosenName) => {
            soundEngine.playTap();
            handleSavePlayerName(chosenName);
            setSessionMode({ ...sessionMode, playerName: chosenName });
            setActiveStartLevel(1);
            setSessionKey((k) => k + 1);
            setPhase('PLAYING');
          }}
          onCancel={handleExitToDashboard}
        />
      )}

      {phase === 'PASS_PLAY_HANDOFF' && sessionMode.type === 'PASS_PLAY' && (
        <ChallengeIntroScreen
          mode={sessionMode.activePlayer === 1 ? 'PASS_PLAY_P1' : 'PASS_PLAY_P2'}
          game={activeGame}
          seed={activeSeed}
          activePlayerName={
            sessionMode.activePlayer === 1
              ? sessionMode.player1Name
              : sessionMode.player2Name
          }
          opponentName={
            sessionMode.activePlayer === 1
              ? sessionMode.player2Name
              : sessionMode.player1Name
          }
          targetScore={
            sessionMode.activePlayer === 2 ? sessionMode.player1Result?.score : undefined
          }
          onStart={() => {
            soundEngine.playTap();
            setActiveStartLevel(1);
            setSessionKey((k) => k + 1);
            setPhase('PLAYING');
          }}
          onCancel={handleExitToDashboard}
        />
      )}

      {(phase === 'PLAYING' || phase === 'PAUSED') && (
        <GameArena
          key={`${activeGame.id}-${activeSeed}-${sessionKey}`}
          game={activeGame}
          seed={activeSeed}
          initialLevel={activeStartLevel}
          paused={phase === 'PAUSED' || helpGameId !== null}
          showPauseModal={phase === 'PAUSED' && helpGameId === null}
          muted={storage.muted}
          activePlayerLabel={activePlayerLabel}
          vsTarget={vsTarget}
          hardcoreMode={
            sessionMode.type === 'SOLO' &&
            playerLevelInfo.level >= 5 &&
            storage.profile.hardcoreSuddenDeath
          }
          onToggleMute={handleToggleMute}
          onPause={() => setPhase('PAUSED')}
          onResume={() => setPhase('PLAYING')}
          onRestart={handleRestartCurrent}
          onExit={handleExitToDashboard}
          onOpenHelp={() => {
            soundEngine.playTap();
            setHelpGameId(activeGame.id);
          }}
          onComplete={handleCompleteRound}
        />
      )}

      {phase === 'SUMMARY' && lastComparison && (
        <SummaryModal
          game={activeGame}
          comparison={lastComparison}
          todayRecord={todayRecord}
          playerName={
            sessionMode.type === 'SEEDED_CREATE'
              ? sessionMode.playerName
              : storage.playerName || 'Player 1'
          }
          autoAdvance={storage.autoAdvance}
          autoAdvancePaused={challengeModalOpen || helpGameId !== null}
          autoShowShareBanner={sessionMode.type === 'SEEDED_CREATE'}
          canRevive={!reviveUsed}
          onToggleAutoAdvance={handleToggleAutoAdvance}
          onContinueNextLevel={handleContinueSameGame}
          onReviveCurrentLevel={handleReviveCurrentLevel}
          onRestartFromLevelOne={handleRestartCurrent}
          onOpenChallenge={() => {
            soundEngine.playTap();
            setChallengeModalRound(lastComparison.metrics);
            setChallengeModalOpen(true);
          }}
          onDashboard={handleExitToDashboard}
        />
      )}

      {phase === 'BATTLE_SUMMARY' && battleSummary && (
        <BattleSummaryModal
          game={activeGame}
          battle={battleSummary}
          onRematch={handleBattleRematch}
          onDashboard={handleExitToDashboard}
        />
      )}

      {profileModalOpen && (
        <PlayerProfileModal
          storage={storage}
          initialTab={profileModalInitialTab}
          muted={storage.muted}
          vibrationEnabled={storage.vibrationEnabled ?? true}
          onToggleMute={handleToggleMute}
          onToggleVibration={handleToggleVibration}
          onUpdateProfile={handleUpdatePlayerProfile}
          onOpenFullAnalytics={() => {
            setProfileModalOpen(false);
            setPhase('PROFILE');
          }}
          onOpenLegal={(page) => {
            setProfileModalOpen(false);
            setLegalPage(page);
          }}
          onClose={() => setProfileModalOpen(false)}
        />
      )}

      {levelUpCelebration && (
        <LevelUpRewardModal
          levelInfo={levelUpCelebration.levelInfo}
          unlockedRewards={levelUpCelebration.unlockedRewards}
          onEquipRewards={handleEquipCelebratedRewards}
          onOpenRewardsTab={() => {
            setLevelUpCelebration(null);
            setProfileModalInitialTab('rewards');
            setProfileModalOpen(true);
          }}
          onClose={() => setLevelUpCelebration(null)}
        />
      )}

      {challengeModalOpen && (
        <ChallengeModal
          defaultPlayerName={storage.playerName || 'Player 1'}
          initialGameId={activeGameId}
          completedRound={challengeModalRound}
          onSavePlayerName={handleSavePlayerName}
          onStartSeededRound={handleStartSeededChallengeCreation}
          onStartPassPlay={handleStartPassPlay}
          onAcceptLinkChallenge={handleAcceptLinkChallenge}
          onOpenResultReply={handleOpenResultReply}
          onClose={() => setChallengeModalOpen(false)}
        />
      )}

      {helpGame && (
        <HowToPlayModal
          game={helpGame}
          inActiveGame={phase === 'PLAYING' || phase === 'PAUSED'}
          onClose={() => {
            soundEngine.playTap();
            setHelpGameId(null);
          }}
        />
      )}

      {legalPage && (
        <LegalModal
          page={legalPage}
          onChangePage={(next) => {
            soundEngine.playTap();
            setLegalPage(next);
          }}
          onClose={() => {
            soundEngine.playTap();
            setLegalPage(null);
          }}
        />
      )}

      {showNativeBottomNav && <AdBannerSlot />}

      {showNativeBottomNav && (
        <NativeBottomNav activeTab={activeBottomTab} onSelectTab={handleSelectBottomTab} />
      )}

      {backExitToastVisible && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 bottom-[calc(9rem+env(safe-area-inset-bottom,0px))] z-50 flex justify-center px-4"
        >
          <div className="rounded-full border border-slate-700/90 bg-slate-900/95 px-5 py-2.5 text-xs font-semibold text-slate-100 shadow-[0_12px_32px_rgba(0,0,0,0.55)] backdrop-blur-md">
            {storage.language === 'bn'
              ? 'বের হতে আবার ব্যাক চাপুন'
              : 'Press back again to exit'}
          </div>
        </div>
      )}

      {showSplash && <NativeSplashScreen onComplete={() => setShowSplash(false)} />}
    </div>
    </LanguageProvider>
  );
}
