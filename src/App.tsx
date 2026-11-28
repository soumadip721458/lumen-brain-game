/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdBannerSlot } from './components/AdBannerSlot';
import { BattleSummaryModal } from './components/BattleSummaryModal';
import { ChallengeIntroScreen } from './components/ChallengeIntroScreen';
import { ChallengeModal } from './components/ChallengeModal';
import { GameArena } from './components/GameArena';
import { HomeDashboard } from './components/HomeDashboard';
import { HowToPlayModal } from './components/HowToPlayModal';
import { LegalModal, LegalModalPage } from './components/LegalModal';
import { OfflineOverlay } from './components/OfflineOverlay';
import { ProfileAnalyticsView } from './components/ProfileAnalyticsView';
import { SummaryModal } from './components/SummaryModal';
import { LanguageProvider } from './context/LanguageContext';
import {
  BattleSummaryData,
  GAME_LIST,
  GameId,
  GamePhase,
  Language,
  RoundComparison,
  RoundMetrics,
  SessionMode,
  StorageState,
} from './types/game';
import { computeCognitiveAnalytics } from './utils/analytics';
import {
  BattleResultReplyPayload,
  ChallengePayload,
  generateSeedCode,
  parseChallengeFromQuery,
  parseResultReplyFromQuery,
} from './utils/rng';
import { soundEngine } from './utils/sound';
import {
  getTodayRecord,
  loadPlayerData,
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
    return loaded;
  });

  const initialResultReply = useMemo<BattleResultReplyPayload | null>(() => {
    if (typeof window === 'undefined') return null;
    return parseResultReplyFromQuery(window.location.search);
  }, []);

  const initialChallenge = useMemo<ChallengePayload | null>(() => {
    if (typeof window === 'undefined' || initialResultReply) return null;
    return parseChallengeFromQuery(window.location.search);
  }, [initialResultReply]);

  const [phase, setPhase] = useState<GamePhase>(() => {
    if (initialResultReply) return 'BATTLE_SUMMARY';
    if (initialChallenge) return 'CHALLENGE_INTRO';
    return 'HOME';
  });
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
  const [helpGameId, setHelpGameId] = useState<GameId | null>(null);
  const [legalPage, setLegalPage] = useState<LegalModalPage | null>(null);
  const [reviveUsed, setReviveUsed] = useState<boolean>(false);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleRetryConnection = useCallback((): boolean => {
    const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
    setIsOffline(!online);
    if (online) {
      soundEngine.playTap();
    }
    return online;
  }, []);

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

  const handleSavePlayerName = useCallback((name: string) => {
    const trimmed = name.trim().slice(0, 24);
    setStorage((prev) => {
      if (prev.playerName === trimmed) return prev;
      const next = { ...prev, playerName: trimmed };
      saveStorageState(next);
      return next;
    });
  }, []);

  const handleRestoreProgress = useCallback((restoredState: StorageState) => {
    soundEngine.setMuted(restoredState.muted);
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
    }
  }, [storage.language]);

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

      const { nextState, comparison } = recordRoundOutcome(storage, metrics);
      setStorage(nextState);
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

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if (isTextInput || isOffline) return;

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
        if (challengeModalOpen) {
          e.preventDefault();
          setChallengeModalOpen(false);
          return;
        }
        if (phase === 'PROFILE') {
          e.preventDefault();
          setPhase('HOME');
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
  }, [phase, isOffline, challengeModalOpen, helpGameId, legalPage, todayRecord, handleToggleMute, handleStartSoloGame]);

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
    <div className="min-h-full w-full bg-[#080C14] text-slate-100">
      {phase === 'HOME' && (
        <HomeDashboard
          stats={storage.stats}
          todayRecord={todayRecord}
          brainIndex={analytics.brainIndex}
          rankTitle={analytics.rank.title}
          muted={storage.muted}
          onToggleMute={handleToggleMute}
          onStartGame={(id) => handleStartSoloGame(id, 1)}
          onOpenChallenge={() => {
            soundEngine.playTap();
            setChallengeModalRound(null);
            setChallengeModalOpen(true);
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

      {phase === 'PROFILE' && (
        <ProfileAnalyticsView
          storage={storage}
          muted={storage.muted}
          onToggleMute={handleToggleMute}
          onSavePlayerName={handleSavePlayerName}
          onRestoreProgress={handleRestoreProgress}
          onStartGame={(id) => handleStartSoloGame(id, 1)}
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
          paused={phase === 'PAUSED' || helpGameId !== null || isOffline}
          showPauseModal={phase === 'PAUSED' && helpGameId === null && !isOffline}
          muted={storage.muted}
          activePlayerLabel={activePlayerLabel}
          vsTarget={vsTarget}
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
          autoAdvancePaused={challengeModalOpen || helpGameId !== null || isOffline}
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
          onClose={() => {
            soundEngine.playTap();
            setLegalPage(null);
          }}
        />
      )}

      {(phase === 'HOME' ||
        phase === 'PROFILE' ||
        phase === 'SUMMARY' ||
        phase === 'BATTLE_SUMMARY') && <AdBannerSlot />}

      {isOffline && <OfflineOverlay onRetry={handleRetryConnection} />}
    </div>
    </LanguageProvider>
  );
}
