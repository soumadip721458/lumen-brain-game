import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  GameMeta,
  LiveGameState,
  MiniGameAction,
  ROUND_DURATION_SECONDS,
  RoundMetrics,
  ScorePopup,
  getMultiplierForStreak,
} from '../types/game';
import { getLocalizedGame } from '../utils/i18n';
import { soundEngine } from '../utils/sound';
import { GameHud } from './GameHud';
import { PauseModal } from './PauseModal';
import { ChimpGridGame } from './games/ChimpGridGame';
import { DualNBackGame } from './games/DualNBackGame';
import { LaserBounceGame } from './games/LaserBounceGame';
import { LogicDeductorGame } from './games/LogicDeductorGame';
import { OddOneOutGame } from './games/OddOneOutGame';
import { PatternMatrixGame } from './games/PatternMatrixGame';
import { QuickMathGame } from './games/QuickMathGame';
import { SequenceTrailGame } from './games/SequenceTrailGame';
import { StroopReflexGame } from './games/StroopReflexGame';

interface GameArenaProps {
  game: GameMeta;
  seed: string;
  initialLevel?: number;
  paused: boolean;
  showPauseModal: boolean;
  muted: boolean;
  activePlayerLabel?: string;
  vsTarget?: { opponentName: string; targetScore: number } | null;
  hardcoreMode?: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
  onExit: () => void;
  onOpenHelp: () => void;
  onComplete: (metrics: RoundMetrics) => void;
}

function createInitialLiveState(startLevel: number): LiveGameState {
  const safeLevel = Math.max(1, Math.floor(startLevel));
  return {
    score: 0,
    streak: 0,
    multiplier: 1.0,
    level: safeLevel,
    correctCount: 0,
    wrongCount: 0,
    reactionSamples: [],
    maxStreak: 0,
    maxLevel: safeLevel,
  };
}

export const GameArena: React.FC<GameArenaProps> = ({
  game,
  seed,
  initialLevel = 1,
  paused,
  showPauseModal,
  muted,
  activePlayerLabel,
  vsTarget,
  hardcoreMode = false,
  onToggleMute,
  onPause,
  onResume,
  onRestart,
  onExit,
  onOpenHelp,
  onComplete,
}) => {
  const { lang } = useLanguage();
  const localizedGame = getLocalizedGame(game.id, lang);
  const safeStartLevel = Math.max(1, Math.floor(initialLevel));
  const [live, setLive] = useState<LiveGameState>(() => createInitialLiveState(safeStartLevel));
  const [timeRemaining, setTimeRemaining] = useState<number>(ROUND_DURATION_SECONDS);
  const [popup, setPopup] = useState<ScorePopup | null>(null);

  const liveRef = useRef<LiveGameState>(createInitialLiveState(safeStartLevel));
  const timeRemainingRef = useRef<number>(ROUND_DURATION_SECONDS);
  const completedRef = useRef<boolean>(false);
  const lastWholeSecRef = useRef<number>(ROUND_DURATION_SECONDS);
  const popupIdRef = useRef<number>(0);

  const finalizeRound = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    soundEngine.playRoundComplete();

    const s = liveRef.current;
    const totalAttempts = s.correctCount + s.wrongCount;
    const accuracy = totalAttempts > 0 ? Math.round((s.correctCount / totalAttempts) * 100) : 0;
    const avgReactionMs =
      s.reactionSamples.length > 0
        ? Math.round(
            s.reactionSamples.reduce((sum, v) => sum + v, 0) / s.reactionSamples.length
          )
        : 0;

    onComplete({
      gameId: game.id,
      seed,
      score: s.score,
      correctCount: s.correctCount,
      wrongCount: s.wrongCount,
      accuracy,
      avgReactionMs,
      maxStreak: s.maxStreak,
      startLevel: safeStartLevel,
      endLevel: s.level,
      maxLevel: s.maxLevel,
      completedAt: new Date().toISOString(),
    });
  }, [game.id, seed, safeStartLevel, onComplete]);

  // 60-second clamped rAF countdown loop (pauses cleanly when paused)
  useEffect(() => {
    if (paused || completedRef.current) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dtSec = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const nextTime = Math.max(0, timeRemainingRef.current - dtSec);
      timeRemainingRef.current = nextTime;
      setTimeRemaining(nextTime);

      const ceilSec = Math.ceil(nextTime);
      if (ceilSec < lastWholeSecRef.current) {
        lastWholeSecRef.current = ceilSec;
        if (ceilSec > 0 && ceilSec <= 5) {
          soundEngine.playTick(ceilSec <= 3);
        }
      }

      if (nextTime <= 0) {
        finalizeRound();
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, finalizeRound]);

  // Automatically pause if browser tab loses visibility so player never loses time
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && !paused && !completedRef.current) {
        onPause();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [paused, onPause]);

  // Strict mobile touch & scroll lock during active gameplay to prevent pull-to-refresh or double-tap zoom
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const prevHtmlOverscroll = htmlEl.style.overscrollBehaviorY;
    const prevBodyOverscroll = bodyEl.style.overscrollBehaviorY;
    const prevBodyTouch = bodyEl.style.touchAction;

    htmlEl.style.overscrollBehaviorY = 'none';
    bodyEl.style.overscrollBehaviorY = 'none';
    bodyEl.style.touchAction = 'manipulation';

    return () => {
      htmlEl.style.overscrollBehaviorY = prevHtmlOverscroll;
      bodyEl.style.overscrollBehaviorY = prevBodyOverscroll;
      bodyEl.style.touchAction = prevBodyTouch;
    };
  }, []);

  const handleRecordAction = useCallback((action: MiniGameAction) => {
    if (completedRef.current) return;

    const prev = liveRef.current;
    let next: LiveGameState;
    let popupText = '';
    let popupTone: ScorePopup['tone'] = 'positive';

    if (action.correct) {
      const nextStreak = prev.streak + 1;
      const nextMultiplier = getMultiplierForStreak(nextStreak);
      const hardcoreBonus = hardcoreMode ? 1.25 : 1.0;
      const earned = Math.round(action.basePoints * nextMultiplier * hardcoreBonus);
      const nextLevel = Math.max(1, prev.level + (action.levelDelta ?? 0));
      const leveledUp = nextLevel > prev.level;

      const nextSamples =
        action.reactionMs && action.reactionMs > 0 && action.reactionMs < 15000
          ? [...prev.reactionSamples, action.reactionMs]
          : prev.reactionSamples;

      next = {
        score: prev.score + earned,
        streak: nextStreak,
        multiplier: nextMultiplier,
        level: nextLevel,
        correctCount: prev.correctCount + 1,
        wrongCount: prev.wrongCount,
        reactionSamples: nextSamples,
        maxStreak: Math.max(prev.maxStreak, nextStreak),
        maxLevel: Math.max(prev.maxLevel, nextLevel),
      };

      if (!action.suppressSound) {
        if (leveledUp) {
          soundEngine.playLevelUp();
        } else {
          soundEngine.playCorrect(nextStreak);
        }
      }

      popupTone = leveledUp ? 'level' : 'positive';
      popupText = action.popupLabel ? `${action.popupLabel} · +${earned}` : `+${earned}`;
    } else {
      const nextLevel = Math.max(1, prev.level + (action.levelDelta ?? 0));
      next = {
        ...prev,
        streak: 0,
        multiplier: 1.0,
        level: nextLevel,
        wrongCount: prev.wrongCount + 1,
      };

      if (!action.suppressSound) {
        soundEngine.playWrong();
      }

      popupTone = 'negative';
      popupText = hardcoreMode
        ? lang === 'bn'
          ? 'সাডেন-ডেথ!'
          : 'Sudden Death!'
        : action.popupLabel ?? (lang === 'bn' ? 'ভুল' : 'Miss');
    }

    liveRef.current = next;
    setLive(next);

    popupIdRef.current += 1;
    setPopup({
      id: popupIdRef.current,
      text: popupText,
      tone: popupTone,
    });

    if (!action.correct && hardcoreMode) {
      window.setTimeout(() => {
        finalizeRound();
      }, 320);
    }
  }, [lang, hardcoreMode, finalizeRound]);

  const renderActiveMiniGame = () => {
    const sharedProps = {
      seed,
      paused,
      level: live.level,
      streak: live.streak,
      onRecordAction: handleRecordAction,
      onEndRoundEarly: finalizeRound,
    };

    switch (game.id) {
      case 'pattern-matrix':
        return <PatternMatrixGame {...sharedProps} />;
      case 'stroop-reflex':
        return <StroopReflexGame {...sharedProps} />;
      case 'quick-math':
        return <QuickMathGame {...sharedProps} />;
      case 'sequence-trail':
        return <SequenceTrailGame {...sharedProps} />;
      case 'dual-n-back':
        return <DualNBackGame {...sharedProps} />;
      case 'logic-deductor':
        return <LogicDeductorGame {...sharedProps} />;
      case 'odd-one-out':
        return <OddOneOutGame {...sharedProps} />;
      case 'chimp-grid':
        return <ChimpGridGame {...sharedProps} />;
      case 'laser-bounce':
        return <LaserBounceGame {...sharedProps} />;
    }
  };

  return (
    <div className="flex min-h-[100dvh] w-full flex-col overflow-x-hidden bg-[#080C14] pb-safe touch-manipulation overscroll-y-none select-none">
      <GameHud
        game={game}
        timeRemaining={timeRemaining}
        score={live.score}
        streak={live.streak}
        multiplier={live.multiplier}
        level={live.level}
        muted={muted}
        activePlayerLabel={activePlayerLabel}
        vsTarget={vsTarget}
        onToggleMute={onToggleMute}
        onPause={onPause}
        onOpenHelp={onOpenHelp}
      />

      {/* Centered Playfield (>85% unobstructed canvas, locked against mobile scroll/zoom) */}
      <main className="relative flex flex-1 flex-col items-center justify-center px-4 py-4 touch-manipulation overscroll-y-none select-none sm:px-6 sm:py-7">
        {/* Non-occluding floating score/level feedback lane */}
        <div
          className="pointer-events-none mb-2 flex h-7 items-center justify-center"
          aria-live="polite"
        >
          {popup && (
            <span
              key={popup.id}
              className={`font-mono-tabular animate-lumen-float text-sm font-semibold ${
                popup.tone === 'level'
                  ? 'text-amber-300'
                  : popup.tone === 'positive'
                    ? 'text-emerald-300'
                    : 'text-rose-400'
              }`}
            >
              {popup.text}
            </span>
          )}
        </div>

        {renderActiveMiniGame()}

        {/* Single flat control-hint line */}
        <p className="mt-5 text-center text-xs text-slate-500">
          {localizedGame.controlsHint} · {lang === 'bn' ? 'সিড' : 'Seed'} #{seed}
        </p>
      </main>

      {showPauseModal && (
        <PauseModal
          game={game}
          score={live.score}
          timeRemaining={timeRemaining}
          onResume={onResume}
          onRestart={onRestart}
          onExit={onExit}
        />
      )}
    </div>
  );
};
