import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Flame, Volume2, VolumeX, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getMultiplierForStreak } from '../types/game';
import {
  BATTLE_ROUNDS,
  BATTLE_ROUND_SECONDS,
  BATTLE_TOTAL_ROUNDS,
  BattleFinalStats,
  BattleModeType,
  BattlePlayerProfile,
  BattleQuestion,
  generateBattleQuestion,
  getAIProfileParams,
} from '../utils/battleEngine';
import { soundEngine } from '../utils/sound';
import { PlayerAvatar } from './PlayerAvatar';

interface MindBattleArenaProps {
  seed: string;
  mode: BattleModeType;
  player: BattlePlayerProfile;
  opponent: BattlePlayerProfile;
  muted: boolean;
  onToggleMute: () => void;
  /** External live opponent score state (driven by PeerJS in friend-p2p mode) */
  remoteOpponentState: {
    score: number;
    streak: number;
    correctCount: number;
    wrongCount: number;
  };
  /** Sends local score deltas over PeerJS data channel in real time */
  onBroadcastLocalScore: (payload: {
    score: number;
    streak: number;
    roundIndex: number;
    correctCount: number;
    wrongCount: number;
  }) => void;
  onCompleteBattle: (playerStats: BattleFinalStats, opponentStats: BattleFinalStats) => void;
  onExit: () => void;
}

const ROUND_INTRO_MS = 1350;

export const MindBattleArena: React.FC<MindBattleArenaProps> = ({
  seed,
  mode,
  player,
  opponent,
  muted,
  onToggleMute,
  remoteOpponentState,
  onBroadcastLocalScore,
  onCompleteBattle,
  onExit,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const [roundIndex, setRoundIndex] = useState<number>(0);
  const [stage, setStage] = useState<'ROUND_INTRO' | 'ACTIVE'>('ROUND_INTRO');
  const [timeLeft, setTimeLeft] = useState<number>(BATTLE_ROUND_SECONDS);
  const [qIndex, setQIndex] = useState<number>(0);
  const [question, setQuestion] = useState<BattleQuestion>(() =>
    generateBattleQuestion(seed, 0, 0)
  );

  // Player live stats
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [maxStreak, setMaxStreak] = useState<number>(0);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [wrongCount, setWrongCount] = useState<number>(0);
  const [feedbackPopup, setFeedbackPopup] = useState<{
    id: number;
    text: string;
    positive: boolean;
  } | null>(null);
  const [flashChoice, setFlashChoice] = useState<{ idx: number; ok: boolean } | null>(null);

  // Pattern memory mini-round sub-state
  const [patternPhase, setPatternPhase] = useState<'PEEK' | 'RECALL'>('PEEK');
  const [patternFound, setPatternFound] = useState<number[]>([]);
  const [patternWrong, setPatternWrong] = useState<number | null>(null);

  // AI Bot local live stats (used when opponent.isBot === true)
  const [botStats, setBotStats] = useState<{
    score: number;
    streak: number;
    maxStreak: number;
    correctCount: number;
    wrongCount: number;
  }>({ score: 0, streak: 0, maxStreak: 0, correctCount: 0, wrongCount: 0 });

  const playerStatsRef = useRef<BattleFinalStats>({
    score: 0,
    correctCount: 0,
    wrongCount: 0,
    maxStreak: 0,
  });
  const botStatsRef = useRef({
    score: 0,
    streak: 0,
    maxStreak: 0,
    correctCount: 0,
    wrongCount: 0,
  });
  const remoteStatsRef = useRef({
    score: 0,
    streak: 0,
    maxStreak: 0,
    correctCount: 0,
    wrongCount: 0,
  });
  const finishedRef = useRef(false);
  const popupIdRef = useRef(0);
  const lastWholeSecRef = useRef(BATTLE_ROUND_SECONDS);
  const roundIndexRef = useRef(0);
  const streakRef = useRef(0);

  // Sync incoming remote PeerJS updates into ref for accurate final reconciliation
  useEffect(() => {
    remoteStatsRef.current = {
      score: remoteOpponentState.score,
      streak: remoteOpponentState.streak,
      maxStreak: Math.max(remoteStatsRef.current.maxStreak, remoteOpponentState.streak),
      correctCount: remoteOpponentState.correctCount,
      wrongCount: remoteOpponentState.wrongCount,
    };
  }, [remoteOpponentState]);

  // Strict mobile touch & scroll lock during active 1v1 gameplay
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const prevHtmlOverscroll = htmlEl.style.overscrollBehaviorY;
    const prevBodyOverscroll = bodyEl.style.overscrollBehaviorY;
    const prevBodyTouch = bodyEl.style.touchAction;

    htmlEl.style.overscrollBehaviorY = 'contain';
    bodyEl.style.overscrollBehaviorY = 'contain';
    bodyEl.style.touchAction = 'manipulation';

    return () => {
      htmlEl.style.overscrollBehaviorY = prevHtmlOverscroll;
      bodyEl.style.overscrollBehaviorY = prevBodyOverscroll;
      bodyEl.style.touchAction = prevBodyTouch;
    };
  }, []);

  const loadQuestion = useCallback(
    (rIdx: number, nextQ: number) => {
      const q = generateBattleQuestion(seed, rIdx, nextQ);
      setQIndex(nextQ);
      setQuestion(q);
      setFlashChoice(null);
      if (q.kind === 'pattern-memory') {
        setPatternPhase('PEEK');
        setPatternFound([]);
        setPatternWrong(null);
      }
    },
    [seed]
  );

  // Pattern memory peek timer (1.05s)
  useEffect(() => {
    if (stage !== 'ACTIVE' || question.kind !== 'pattern-memory' || patternPhase !== 'PEEK') {
      return;
    }
    const id = window.setTimeout(() => {
      setPatternPhase('RECALL');
    }, question.memorizeMs);
    return () => window.clearTimeout(id);
  }, [stage, question, patternPhase]);

  // Round intro delay -> Active 10-second countdown loop -> Advance through 5 rounds
  useEffect(() => {
    roundIndexRef.current = roundIndex;

    if (stage === 'ROUND_INTRO') {
      soundEngine.playTick(false);
      loadQuestion(roundIndex, 0);
      setTimeLeft(BATTLE_ROUND_SECONDS);
      lastWholeSecRef.current = BATTLE_ROUND_SECONDS;

      const id = window.setTimeout(() => {
        setStage('ACTIVE');
      }, ROUND_INTRO_MS);
      return () => window.clearTimeout(id);
    }

    let rafId = 0;
    let remaining = BATTLE_ROUND_SECONDS;
    let lastNow = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;
      remaining = Math.max(0, remaining - dt);
      setTimeLeft(remaining);

      const whole = Math.ceil(remaining);
      if (whole < lastWholeSecRef.current) {
        lastWholeSecRef.current = whole;
        if (whole > 0 && whole <= 3) {
          soundEngine.playTick(true);
        }
      }

      if (remaining <= 0) {
        if (roundIndex + 1 >= BATTLE_TOTAL_ROUNDS) {
          if (!finishedRef.current) {
            finishedRef.current = true;
            const oppFinal: BattleFinalStats = opponent.isBot
              ? {
                  score: botStatsRef.current.score,
                  correctCount: botStatsRef.current.correctCount,
                  wrongCount: botStatsRef.current.wrongCount,
                  maxStreak: botStatsRef.current.maxStreak,
                }
              : {
                  score: remoteStatsRef.current.score,
                  correctCount: remoteStatsRef.current.correctCount,
                  wrongCount: remoteStatsRef.current.wrongCount,
                  maxStreak: remoteStatsRef.current.maxStreak,
                };
            onCompleteBattle(playerStatsRef.current, oppFinal);
          }
          return;
        }
        setRoundIndex((prev) => prev + 1);
        setStage('ROUND_INTRO');
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [stage, roundIndex, loadQuestion, opponent.isBot, onCompleteBattle]);

  // Realistic Smart AI Bot dynamic scoring engine during active rounds
  useEffect(() => {
    if (!opponent.isBot || stage !== 'ACTIVE') return;
    const params = getAIProfileParams(opponent.difficulty ?? 'medium');
    const roundDef = BATTLE_ROUNDS[roundIndex] ?? BATTLE_ROUNDS[0];
    let cancelled = false;
    let timerId = 0;

    const scheduleBotMove = () => {
      if (cancelled || finishedRef.current) return;
      const delay =
        params.minDelayMs + Math.random() * (params.maxDelayMs - params.minDelayMs);
      // Pattern memory takes slightly longer for realistic human-like pacing
      const adjustedDelay =
        roundDef.kind === 'pattern-memory' ? delay * 1.45 : delay;

      timerId = window.setTimeout(() => {
        if (cancelled || finishedRef.current) return;
        const isCorrect = Math.random() < params.accuracy;
        const prev = botStatsRef.current;

        if (isCorrect) {
          const nextStreak = prev.streak + 1;
          const mult = getMultiplierForStreak(nextStreak);
          const base = roundDef.kind === 'pattern-memory' ? 125 : 85;
          const pts = Math.round(base * roundDef.pointsMultiplier * mult);
          const updated = {
            score: prev.score + pts,
            streak: nextStreak,
            maxStreak: Math.max(prev.maxStreak, nextStreak),
            correctCount: prev.correctCount + 1,
            wrongCount: prev.wrongCount,
          };
          botStatsRef.current = updated;
          setBotStats(updated);
        } else {
          const updated = {
            ...prev,
            streak: 0,
            wrongCount: prev.wrongCount + 1,
          };
          botStatsRef.current = updated;
          setBotStats(updated);
        }

        scheduleBotMove();
      }, adjustedDelay);
    };

    scheduleBotMove();
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [opponent.isBot, opponent.difficulty, stage, roundIndex]);

  const recordLocalResult = useCallback(
    (isCorrect: boolean, basePoints: number, label?: string) => {
      const roundDef = BATTLE_ROUNDS[roundIndexRef.current] ?? BATTLE_ROUNDS[0];

      if (isCorrect) {
        const nextStreak = streakRef.current + 1;
        streakRef.current = nextStreak;
        const mult = getMultiplierForStreak(nextStreak);
        const earned = Math.round(basePoints * roundDef.pointsMultiplier * mult);

        const nextScore = playerStatsRef.current.score + earned;
        const nextCorrect = playerStatsRef.current.correctCount + 1;
        const nextMaxStreak = Math.max(playerStatsRef.current.maxStreak, nextStreak);

        playerStatsRef.current = {
          score: nextScore,
          correctCount: nextCorrect,
          wrongCount: playerStatsRef.current.wrongCount,
          maxStreak: nextMaxStreak,
        };

        setScore(nextScore);
        setStreak(nextStreak);
        setMaxStreak(nextMaxStreak);
        setCorrectCount(nextCorrect);

        soundEngine.playCorrect(nextStreak);

        popupIdRef.current += 1;
        setFeedbackPopup({
          id: popupIdRef.current,
          text: label ? `${label} · +${earned}` : `+${earned}`,
          positive: true,
        });

        onBroadcastLocalScore({
          score: nextScore,
          streak: nextStreak,
          roundIndex: roundIndexRef.current,
          correctCount: nextCorrect,
          wrongCount: playerStatsRef.current.wrongCount,
        });
      } else {
        streakRef.current = 0;
        const nextWrong = playerStatsRef.current.wrongCount + 1;

        playerStatsRef.current = {
          ...playerStatsRef.current,
          wrongCount: nextWrong,
        };

        setStreak(0);
        setWrongCount(nextWrong);
        soundEngine.playWrong();

        popupIdRef.current += 1;
        setFeedbackPopup({
          id: popupIdRef.current,
          text: isBn ? 'ভুল' : 'Miss',
          positive: false,
        });

        onBroadcastLocalScore({
          score: playerStatsRef.current.score,
          streak: 0,
          roundIndex: roundIndexRef.current,
          correctCount: playerStatsRef.current.correctCount,
          wrongCount: nextWrong,
        });
      }
    },
    [isBn, onBroadcastLocalScore]
  );

  const handleOptionChoice = useCallback(
    (optionIndex: number) => {
      if (stage !== 'ACTIVE' || question.kind === 'pattern-memory' || flashChoice !== null) {
        return;
      }

      const isCorrect = optionIndex === question.correctIndex;
      setFlashChoice({ idx: optionIndex, ok: isCorrect });
      recordLocalResult(isCorrect, 90);

      window.setTimeout(() => {
        loadQuestion(roundIndexRef.current, qIndex + 1);
      }, 145);
    },
    [stage, question, flashChoice, recordLocalResult, loadQuestion, qIndex]
  );

  // Keyboard shortcuts 1-4 for fast desktop play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (stage !== 'ACTIVE' || question.kind === 'pattern-memory') return;
      if (e.key >= '1' && e.key <= '4') {
        e.preventDefault();
        handleOptionChoice(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, question.kind, handleOptionChoice]);

  const handlePatternTileTap = (tileIdx: number) => {
    if (stage !== 'ACTIVE' || question.kind !== 'pattern-memory' || patternPhase !== 'RECALL') {
      return;
    }
    if (patternFound.includes(tileIdx) || patternWrong !== null) return;

    const isTarget = question.targets.includes(tileIdx);
    if (isTarget) {
      const nextFound = [...patternFound, tileIdx];
      setPatternFound(nextFound);
      if (nextFound.length === question.targets.length) {
        recordLocalResult(true, 145, isBn ? 'প্যাটার্ন সম্পন্ন' : 'Pattern Clear');
        window.setTimeout(() => {
          loadQuestion(roundIndexRef.current, qIndex + 1);
        }, 200);
      } else {
        soundEngine.playCorrect(nextFound.length);
      }
    } else {
      setPatternWrong(tileIdx);
      recordLocalResult(false, 0);
      window.setTimeout(() => {
        loadQuestion(roundIndexRef.current, qIndex + 1);
      }, 280);
    }
  };

  const currentRound = BATTLE_ROUNDS[roundIndex] ?? BATTLE_ROUNDS[0];
  const oppScore = opponent.isBot ? botStats.score : remoteOpponentState.score;
  const oppStreak = opponent.isBot ? botStats.streak : remoteOpponentState.streak;

  const maxBarScale = Math.max(600, score, oppScore) * 1.12;
  const playerBarPct = Math.min(100, Math.round((score / maxBarScale) * 100));
  const oppBarPct = Math.min(100, Math.round((oppScore / maxBarScale) * 100));
  const totalCombined = score + oppScore;
  const tugPct = totalCombined > 0 ? Math.max(12, Math.min(88, (score / totalCombined) * 100)) : 50;

  return (
    <div className="flex min-h-[100dvh] w-full flex-col overflow-x-hidden bg-[#080C14] pb-safe touch-manipulation overscroll-y-none select-none">
      {/* Top Split HUD: Player 1 vs Opponent Live Progress + Round Counter */}
      <header className="border-b border-slate-800/90 bg-[#0B111E]/95 px-3 py-3 pt-safe sm:px-6">
        <div className="mx-auto max-w-4xl">
          {/* Utility micro-row */}
          <div className="mb-2.5 flex items-center justify-between gap-2 text-xs text-slate-400">
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                onExit();
              }}
              className="flex h-8 items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
              <span>{isBn ? 'বের হন' : 'Leave'}</span>
            </button>

            <div className="flex items-center gap-2 font-semibold text-slate-200">
              <span className="font-mono-tabular text-cyan-300">
                {isBn
                  ? `রাউন্ড ${currentRound.roundNumber}/${BATTLE_TOTAL_ROUNDS}`
                  : `Round ${currentRound.roundNumber}/${BATTLE_TOTAL_ROUNDS}`}
              </span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span>{isBn ? currentRound.titleBn : currentRound.titleEn}</span>
              {currentRound.isBonusFinal && (
                <span className="font-mono-tabular text-amber-300">1.5×</span>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/90 text-slate-300 hover:text-white"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5 text-cyan-300" />}
            </button>
          </div>

          {/* 3-Column Split HUD */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-5">
            {/* Player 1 (Left) */}
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <PlayerAvatar
                    avatarId={player.avatarId}
                    photoUrl={player.photoUrl}
                    name={player.name}
                    size="xs"
                  />
                  <span className="truncate text-xs font-bold text-slate-100 sm:text-sm">
                    {player.name}
                  </span>
                </div>
                <span className="font-mono-tabular text-base font-extrabold text-cyan-300 sm:text-xl">
                  {score.toLocaleString()}
                </span>
              </div>

              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-900">
                <div
                  className="h-full rounded-full bg-cyan-400 transition-all duration-200"
                  style={{ width: `${playerBarPct}%` }}
                />
              </div>

              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Flame
                    className={`h-3 w-3 ${streak >= 2 ? 'text-amber-300' : 'text-slate-600'}`}
                  />
                  <span className="font-mono-tabular">
                    {isBn ? `স্ট্রিক ${streak}` : `Streak ${streak}`}
                  </span>
                </span>
                <span className="font-mono-tabular text-slate-500">
                  ×{getMultiplierForStreak(streak).toFixed(1)}
                </span>
              </div>
            </div>

            {/* Center Countdown Clock */}
            <div className="flex flex-col items-center justify-center">
              <div
                className={`font-mono-tabular flex h-12 w-14 items-center justify-center rounded-xl border text-lg font-extrabold sm:h-14 sm:w-16 sm:text-xl ${
                  stage === 'ROUND_INTRO'
                    ? 'border-cyan-400/50 bg-cyan-400/15 text-cyan-200'
                    : timeLeft <= 3
                      ? 'border-rose-400/80 bg-rose-500/20 text-rose-300'
                      : 'border-slate-700 bg-[#0E1626] text-slate-50'
                }`}
              >
                {stage === 'ROUND_INTRO' ? 'GO' : timeLeft.toFixed(1)}
              </div>
            </div>

            {/* Opponent (Right) */}
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tabular text-base font-extrabold text-rose-300 sm:text-xl">
                  {oppScore.toLocaleString()}
                </span>
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-xs font-bold text-slate-100 sm:text-sm">
                    {opponent.name}
                  </span>
                  <PlayerAvatar
                    avatarId={opponent.avatarId}
                    photoUrl={opponent.photoUrl}
                    name={opponent.name}
                    size="xs"
                  />
                </div>
              </div>

              <div className="mt-1.5 flex h-2 w-full justify-end overflow-hidden rounded-full bg-slate-900">
                <div
                  className="h-full rounded-full bg-rose-400 transition-all duration-200"
                  style={{ width: `${oppBarPct}%` }}
                />
              </div>

              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                <span className="truncate text-slate-500">
                  {mode === 'friend-p2p'
                    ? isBn
                      ? 'লাইভ বন্ধু'
                      : 'Live P2P'
                    : opponent.rankLabel}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="font-mono-tabular">
                    {isBn ? `স্ট্রিক ${oppStreak}` : `Streak ${oppStreak}`}
                  </span>
                  <Flame
                    className={`h-3 w-3 ${oppStreak >= 2 ? 'text-rose-300' : 'text-slate-600'}`}
                  />
                </span>
              </div>
            </div>
          </div>

          {/* Tug-of-War Lead Meter */}
          <div className="mt-2.5 flex h-1 w-full overflow-hidden rounded-full bg-slate-900">
            <div
              className="h-full bg-cyan-400 transition-all duration-300"
              style={{ width: `${tugPct}%` }}
            />
            <div
              className="h-full bg-rose-400 transition-all duration-300"
              style={{ width: `${100 - tugPct}%` }}
            />
          </div>
        </div>
      </header>

      {/* Main Centered Battle Playfield */}
      <main className="relative flex flex-1 flex-col items-center justify-center px-4 py-5 sm:px-6">
        {/* Floating Score Popup Lane */}
        <div className="pointer-events-none mb-2 flex h-7 items-center justify-center" aria-live="polite">
          {feedbackPopup && (
            <span
              key={feedbackPopup.id}
              className={`font-mono-tabular animate-lumen-float text-sm font-bold ${
                feedbackPopup.positive ? 'text-emerald-300' : 'text-rose-400'
              }`}
            >
              {feedbackPopup.text}
            </span>
          )}
        </div>

        {/* Round Intro Banner */}
        {stage === 'ROUND_INTRO' ? (
          <div className="animate-lumen-enter flex w-full max-w-md flex-col items-center rounded-2xl border border-cyan-400/40 bg-[#0E1524] px-6 py-10 text-center shadow-[0_0_40px_rgba(34,211,238,0.12)]">
            <p className="font-mono-tabular text-xs font-semibold text-cyan-300">
              {isBn
                ? `রাউন্ড ${currentRound.roundNumber} / ${BATTLE_TOTAL_ROUNDS}`
                : `Round ${currentRound.roundNumber} of ${BATTLE_TOTAL_ROUNDS}`}
            </p>
            <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-slate-50">
              {isBn ? currentRound.titleBn : currentRound.titleEn}
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              {currentRound.isBonusFinal
                ? isBn
                  ? 'ফাইনাল বোনাস রাউন্ড · ১.৫× পয়েন্ট!'
                  : 'Final Lightning Bonus · 1.5× Points!'
                : isBn
                  ? '১০ সেকেন্ডের দ্রুত লড়াই — প্রস্তুত হোন!'
                  : '10-second sprint — get ready!'}
            </p>
          </div>
        ) : (
          <div className="w-full max-w-md">
            {/* QUICK MATH MINI-ROUND */}
            {question.kind === 'quick-math' && (
              <div>
                <div className="flex h-32 items-center justify-center rounded-2xl border border-slate-800/90 bg-[#0D1422] px-4 shadow-inner">
                  <span className="font-mono-tabular text-4xl font-extrabold tracking-tight text-slate-50 sm:text-5xl">
                    {question.prompt}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  {question.options.map((opt, idx) => {
                    const isFlashed = flashChoice?.idx === idx;
                    return (
                      <button
                        key={`${qIndex}-${idx}`}
                        type="button"
                        onClick={() => handleOptionChoice(idx)}
                        className={`font-mono-tabular flex min-h-16 items-center justify-center rounded-xl border text-2xl font-bold transition-all duration-100 active:scale-[0.96] ${
                          isFlashed
                            ? flashChoice.ok
                              ? 'border-emerald-400 bg-emerald-400/25 text-emerald-200'
                              : 'border-rose-400 bg-rose-500/25 text-rose-200'
                            : 'border-slate-800 bg-[#121B2E] text-slate-100 hover:border-amber-400/60 hover:bg-[#17233A]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STROOP REFLEX MINI-ROUND */}
            {question.kind === 'stroop-reflex' && (
              <div>
                <p className="mb-2.5 text-center text-xs font-medium text-slate-400">
                  {isBn ? 'লেখা নয় — কালির রঙে ট্যাপ করুন' : 'Tap the INK color, ignore the word'}
                </p>
                <div className="flex h-32 items-center justify-center rounded-2xl border border-slate-800/90 bg-[#0D1422] px-4">
                  <span
                    className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl"
                    style={{ color: question.inkHex }}
                  >
                    {isBn ? question.wordBn : question.wordEn}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  {question.options.map((opt, idx) => {
                    const isFlashed = flashChoice?.idx === idx;
                    return (
                      <button
                        key={`${qIndex}-${opt.id}`}
                        type="button"
                        onClick={() => handleOptionChoice(idx)}
                        className={`flex min-h-16 items-center justify-center gap-2.5 rounded-xl border px-4 text-base font-bold transition-all duration-100 active:scale-[0.96] ${
                          isFlashed
                            ? flashChoice.ok
                              ? 'border-emerald-400 bg-emerald-400/25 text-emerald-200'
                              : 'border-rose-400 bg-rose-500/25 text-rose-200'
                            : 'border-slate-800 bg-[#121B2E] text-slate-100 hover:border-cyan-400/60 hover:bg-[#17233A]'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full"
                          style={{ backgroundColor: opt.hex }}
                        />
                        <span>{isBn ? opt.labelBn : opt.labelEn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PATTERN MEMORY MINI-ROUND */}
            {question.kind === 'pattern-memory' && (
              <div className="flex flex-col items-center">
                <p className="mb-3 text-center text-xs font-medium text-cyan-300">
                  {patternPhase === 'PEEK'
                    ? isBn
                      ? 'উজ্জ্বল ঘরগুলো মনে রাখুন...'
                      : 'Memorize the glowing tiles...'
                    : isBn
                      ? `বাকি ${question.targets.length - patternFound.length}টি ঘরে ট্যাপ করুন`
                      : `Tap ${question.targets.length - patternFound.length} remaining tiles`}
                </p>

                <div className="grid aspect-square w-full max-w-[290px] grid-cols-3 gap-2.5 rounded-2xl border border-slate-800/90 bg-[#0D1422] p-3">
                  {Array.from({ length: 9 }, (_, idx) => {
                    const isTarget = question.targets.includes(idx);
                    const isFound = patternFound.includes(idx);
                    const isWrong = patternWrong === idx;
                    const showLit = patternPhase === 'PEEK' && isTarget;

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={patternPhase === 'PEEK'}
                        onClick={() => handlePatternTileTap(idx)}
                        className={`flex aspect-square items-center justify-center rounded-xl border transition-all duration-150 active:scale-[0.95] ${
                          showLit
                            ? 'border-cyan-300 bg-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.35)]'
                            : isFound
                              ? 'border-emerald-300 bg-emerald-400 text-slate-950'
                              : isWrong
                                ? 'border-rose-400 bg-rose-500/30 text-rose-200'
                                : 'border-slate-800 bg-[#152033] hover:border-cyan-400/50'
                        }`}
                      >
                        {isFound && <Check className="h-6 w-6 stroke-[2.8]" />}
                        {isWrong && <X className="h-6 w-6 stroke-[2.8]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* LOGIC MINI-ROUND */}
            {question.kind === 'logic' && (
              <div>
                <div className="rounded-2xl border border-slate-800/90 bg-[#0D1422] px-5 py-5 text-center">
                  <div className="space-y-1.5 font-mono-tabular text-lg font-bold text-teal-200 sm:text-xl">
                    {(isBn ? question.cluesBn : question.cluesEn).map((line, i) => (
                      <div key={i}>{line}</div>
                    ))}
                  </div>
                  <p className="mt-3 text-xs font-medium text-slate-400 sm:text-sm">
                    {isBn ? question.questionBn : question.questionEn}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  {(isBn ? question.optionsBn : question.optionsEn).map((opt, idx) => {
                    const isFlashed = flashChoice?.idx === idx;
                    return (
                      <button
                        key={`${qIndex}-${idx}`}
                        type="button"
                        onClick={() => handleOptionChoice(idx)}
                        className={`flex min-h-14 items-center justify-center rounded-xl border px-3 text-lg font-bold transition-all duration-100 active:scale-[0.96] ${
                          isFlashed
                            ? flashChoice.ok
                              ? 'border-emerald-400 bg-emerald-400/25 text-emerald-200'
                              : 'border-rose-400 bg-rose-500/25 text-rose-200'
                            : 'border-slate-800 bg-[#121B2E] text-slate-100 hover:border-teal-400/60 hover:bg-[#17233A]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        <p className="mt-6 text-center text-xs text-slate-500">
          {isBn
            ? `একই সিড #${seed} · সঠিক ${correctCount} · ভুল ${wrongCount} · সেরা স্ট্রিক ${maxStreak}`
            : `Synced Seed #${seed} · ${correctCount} hits · ${wrongCount} misses · Best streak ${maxStreak}`}
        </p>
      </main>
    </div>
  );
};
