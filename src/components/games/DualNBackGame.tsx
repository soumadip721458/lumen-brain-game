import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { MiniGameProps } from '../../types/game';
import { SeededRandom } from '../../utils/rng';

interface NBackStep {
  stepNumber: number;
  position: number;
  isMatch: boolean;
  nBack: number;
  intervalMs: number;
}

function getNBackParams(level: number): { nBack: number; intervalMs: number } {
  let nBack = 2;
  if (level >= 14) {
    nBack = Math.min(6, 4 + Math.floor((level - 14) / 5));
  } else if (level >= 7) {
    nBack = 3;
  }

  const intervalMs =
    level <= 4
      ? 2000
      : Math.max(1100, Math.round(2000 - (level - 4) * 75));

  return { nBack, intervalMs };
}

function generateNextStep(
  seed: string,
  stepNumber: number,
  history: number[],
  level: number
): NBackStep {
  const rng = new SeededRandom(`${seed}:nback:${stepNumber}`);
  const { nBack, intervalMs } = getNBackParams(level);

  const canMatch = history.length >= nBack;
  const targetPos = canMatch ? history[history.length - nBack] : -1;

  const wantMatch = canMatch && rng.next() < 0.38;
  let position: number;

  if (wantMatch) {
    position = targetPos;
  } else {
    const candidates = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((p) => p !== targetPos);
    position = rng.pick(candidates);
  }

  return {
    stepNumber,
    position,
    isMatch: canMatch && position === targetPos,
    nBack,
    intervalMs,
  };
}

export const DualNBackGame: React.FC<MiniGameProps> = ({
  seed,
  paused,
  level,
  onRecordAction,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const historyRef = useRef<number[]>([]);
  const [step, setStep] = useState<NBackStep>(() => {
    const first = generateNextStep(seed, 1, [], level);
    historyRef.current = [first.position];
    return first;
  });

  const [progress, setProgress] = useState(1);
  const [tileVisible, setTileVisible] = useState(true);
  const [tapState, setTapState] = useState<'idle' | 'hit' | 'miss' | 'false'>('idle');
  const [shakeGrid, setShakeGrid] = useState(false);

  const elapsedRef = useRef(0);
  const stepShownAtRef = useRef<number>(performance.now());
  const pausedDurationRef = useRef<number>(0);
  const pauseStartedAtRef = useRef<number | null>(null);
  const respondedRef = useRef(false);
  const matchesFoundRef = useRef(0);
  const levelRef = useRef(level);

  useEffect(() => {
    levelRef.current = level;
  }, [level]);

  useEffect(() => {
    if (paused) {
      pauseStartedAtRef.current = performance.now();
    } else if (pauseStartedAtRef.current !== null) {
      pausedDurationRef.current += performance.now() - pauseStartedAtRef.current;
      pauseStartedAtRef.current = null;
    }
  }, [paused]);

  const advanceStep = useCallback(() => {
    if (step.isMatch && !respondedRef.current) {
      setTapState('miss');
      setShakeGrid(true);
      window.setTimeout(() => setShakeGrid(false), 220);
      onRecordAction({
        correct: false,
        basePoints: 0,
        popupLabel: isBn ? 'মিল মিস হয়েছে' : 'Missed match',
      });
    }

    const nextNum = step.stepNumber + 1;
    const nextStep = generateNextStep(seed, nextNum, historyRef.current, levelRef.current);
    historyRef.current = [...historyRef.current, nextStep.position];

    elapsedRef.current = 0;
    respondedRef.current = false;
    stepShownAtRef.current = performance.now();
    pausedDurationRef.current = 0;
    setStep(nextStep);
    setProgress(1);
    setTileVisible(true);
    setTapState('idle');
  }, [seed, step, isBn, onRecordAction]);

  useEffect(() => {
    if (paused) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(now - lastTime, 50);
      lastTime = now;
      elapsedRef.current += dt;

      const ratio = Math.max(0, 1 - elapsedRef.current / step.intervalMs);
      setProgress(ratio);

      const shouldBeLit = elapsedRef.current < step.intervalMs * 0.78;
      setTileVisible(shouldBeLit);

      if (elapsedRef.current >= step.intervalMs) {
        advanceStep();
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, step, advanceStep]);

  const isWarmup = step.stepNumber <= step.nBack;

  const handleMatchTap = useCallback(() => {
    if (paused || isWarmup || respondedRef.current) return;
    respondedRef.current = true;

    const reactionMs = Math.max(
      90,
      Math.round(performance.now() - stepShownAtRef.current - pausedDurationRef.current)
    );

    if (step.isMatch) {
      setTapState('hit');
      matchesFoundRef.current += 1;
      const shouldLevelUp = matchesFoundRef.current % 3 === 0;
      const levelDelta = shouldLevelUp ? 1 : 0;
      const speedBonus = Math.max(0, Math.round((step.intervalMs - reactionMs) / 22));

      onRecordAction({
        correct: true,
        basePoints: 110 + step.nBack * 25 + speedBonus,
        reactionMs,
        levelDelta,
        popupLabel: shouldLevelUp
          ? isBn
            ? `মিল হয়েছে · লেভেল ${levelRef.current + 1}`
            : `Match · Level ${levelRef.current + 1}`
          : isBn
            ? 'মিল হয়েছে!'
            : 'Match!',
      });
    } else {
      setTapState('false');
      setShakeGrid(true);
      window.setTimeout(() => setShakeGrid(false), 220);

      onRecordAction({
        correct: false,
        basePoints: 0,
        popupLabel: isBn ? 'মিল নেই' : 'Not a match',
      });
    }
  }, [paused, isWarmup, step, isBn, onRecordAction]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused) return;
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        handleMatchTap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paused, handleMatchTap]);

  return (
    <div className="flex w-full max-w-md flex-col items-center justify-center px-2">
      {/* Rule & Step Status */}
      <div className="mb-4 flex w-full items-center justify-between gap-2 text-xs sm:text-sm">
        <span className="font-medium text-slate-200">
          {isWarmup
            ? isBn
              ? `দেখুন ও মনে রাখুন (${step.stepNumber}/${step.nBack})`
              : `Watch & remember (${step.stepNumber}/${step.nBack})`
            : isBn
              ? `${step.nBack} ধাপ আগের অবস্থান মিললে ট্যাপ করুন`
              : `Tap Match if same as ${step.nBack} steps ago`}
        </span>
        <span className="font-mono-tabular shrink-0 text-violet-300">
          {isBn
            ? `${step.nBack}-ব্যাক · ${(step.intervalMs / 1000).toFixed(1)} সে`
            : `${step.nBack}-Back · ${(step.intervalMs / 1000).toFixed(1)}s`}
        </span>
      </div>

      {/* 3x3 Luminous N-Back Grid */}
      <div
        className={`grid aspect-square w-full max-w-[310px] grid-cols-3 gap-2.5 rounded-2xl border border-slate-800/90 bg-[#0D1422] p-3.5 sm:max-w-[340px] sm:gap-3 sm:p-4 ${
          shakeGrid ? 'animate-lumen-shake border-rose-500/50' : ''
        }`}
      >
        {Array.from({ length: 9 }, (_, idx) => {
          const isLit = tileVisible && idx === step.position;
          let tileClass = 'border-slate-800/90 bg-[#152033]';

          if (isLit) {
            if (tapState === 'hit') {
              tileClass =
                'border-emerald-300 bg-emerald-400 text-slate-950 shadow-[0_0_24px_rgba(52,211,153,0.35)] scale-[0.98]';
            } else if (tapState === 'false') {
              tileClass = 'border-rose-400 bg-rose-500/80 text-white scale-[0.98]';
            } else {
              tileClass =
                'border-violet-300/90 bg-violet-400 text-slate-950 shadow-[0_0_24px_rgba(167,139,250,0.38)] animate-lumen-pop';
            }
          }

          return (
            <div
              key={idx}
              className={`flex aspect-square items-center justify-center rounded-xl border transition-all duration-150 ${tileClass}`}
              aria-hidden="true"
            >
              {isLit && tapState === 'hit' && <Check className="h-6 w-6 stroke-[2.5]" />}
              {isLit && tapState === 'false' && <X className="h-6 w-6 stroke-[2.5]" />}
              {isLit && tapState === 'idle' && (
                <span className="h-3 w-3 rotate-45 rounded-[2px] bg-slate-950/70" />
              )}
            </div>
          );
        })}
      </div>

      {/* Beat Progress Bar */}
      <div className="mt-4 h-1.5 w-full max-w-[310px] overflow-hidden rounded-full bg-slate-900 sm:max-w-[340px]">
        <div
          className={`h-full origin-left rounded-full ${
            tapState === 'hit'
              ? 'bg-emerald-400'
              : tapState === 'false' || tapState === 'miss'
                ? 'bg-rose-400'
                : 'bg-violet-400'
          }`}
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      {/* Tactile MATCH Button */}
      <button
        type="button"
        disabled={paused || isWarmup || respondedRef.current}
        onClick={handleMatchTap}
        className={`mt-5 flex min-h-[60px] w-full max-w-[310px] items-center justify-center gap-2.5 rounded-xl border text-base font-bold tracking-tight transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 sm:max-w-[340px] ${
          isWarmup
            ? 'cursor-not-allowed border-slate-800 bg-slate-900/70 text-slate-500'
            : tapState === 'hit'
              ? 'border-emerald-400 bg-emerald-400/20 text-emerald-200'
              : tapState === 'false'
                ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                : 'border-violet-400/60 bg-violet-400/15 text-violet-100 hover:border-violet-300 hover:bg-violet-400/25'
        }`}
      >
        <Sparkles className="h-4 w-4" />
        <span>
          {isWarmup
            ? isBn
              ? `প্রথমে ${step.nBack} ধাপ মনে রাখুন`
              : `Memorize ${step.nBack} steps first`
            : tapState === 'hit'
              ? isBn
                ? 'মিল হয়েছে!'
                : 'Matched!'
              : tapState === 'false'
                ? isBn
                  ? 'ভুল ট্যাপ'
                  : 'False Alarm'
                : isBn
                  ? 'মিল আছে'
                  : 'MATCH POSITION'}
        </span>
      </button>

      <div className="font-mono-tabular mt-2.5 text-xs text-slate-500">
        {isBn
          ? `ধাপ ${step.stepNumber} · ${step.nBack}-ধাপ স্মৃতি বাফার`
          : `Step ${step.stepNumber} · ${step.nBack}-back memory buffer`}
      </div>
    </div>
  );
};
