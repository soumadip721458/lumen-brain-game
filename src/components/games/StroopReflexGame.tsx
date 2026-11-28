import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { MiniGameProps } from '../../types/game';
import { SeededRandom } from '../../utils/rng';

type ColorKey = 'RED' | 'BLUE' | 'GREEN' | 'YELLOW' | 'PURPLE' | 'ORANGE';

interface ColorDef {
  key: ColorKey;
  label: string;
  labelBn: string;
  hex: string;
  textClass: string;
  shape: 'circle' | 'square' | 'triangle' | 'diamond' | 'hex' | 'cross';
}

const CORE_COLORS: ColorDef[] = [
  { key: 'RED', label: 'Red', labelBn: 'লাল', hex: '#FB7185', textClass: 'text-rose-400', shape: 'circle' },
  { key: 'BLUE', label: 'Blue', labelBn: 'নীল', hex: '#38BDF8', textClass: 'text-sky-400', shape: 'square' },
  { key: 'GREEN', label: 'Green', labelBn: 'সবুজ', hex: '#34D399', textClass: 'text-emerald-400', shape: 'triangle' },
  { key: 'YELLOW', label: 'Yellow', labelBn: 'হলুদ', hex: '#FBBF24', textClass: 'text-amber-400', shape: 'diamond' },
];

const EXTENDED_COLORS: ColorDef[] = [
  ...CORE_COLORS,
  { key: 'PURPLE', label: 'Purple', labelBn: 'বেগুনি', hex: '#C084FC', textClass: 'text-purple-400', shape: 'hex' },
  { key: 'ORANGE', label: 'Orange', labelBn: 'কমলা', hex: '#FB923C', textClass: 'text-orange-400', shape: 'cross' },
];

interface StroopTrial {
  id: number;
  word: ColorDef;
  ink: ColorDef;
  buttonOrder: ColorDef[];
  distractorTints: Record<ColorKey, string> | null;
  timeLimitMs: number | null;
}

function getPromptTimeLimitMs(level: number): number | null {
  if (level < 8) return null;
  return Math.max(1050, Math.round(3200 - (level - 8) * 145));
}

function createTrial(
  seed: string,
  level: number,
  id: number,
  prevInkKey?: ColorKey
): StroopTrial {
  const rng = new SeededRandom(`${seed}:stroop:${id}`);
  const palette = level >= 6 ? EXTENDED_COLORS : CORE_COLORS;

  const inkCandidates = prevInkKey ? palette.filter((c) => c.key !== prevInkKey) : palette;
  const ink = rng.pick(inkCandidates);

  const allowCongruent = level >= 3 && rng.next() < 0.18;
  const wordCandidates = allowCongruent ? [ink] : palette.filter((c) => c.key !== ink.key);
  const word = rng.pick(wordCandidates);

  const buttonOrder = level >= 4 ? rng.shuffle(palette) : palette;
  let distractorTints: Record<ColorKey, string> | null = null;
  if (level >= 4) {
    distractorTints = {} as Record<ColorKey, string>;
    for (const c of palette) {
      const others = palette.filter((o) => o.key !== c.key);
      distractorTints[c.key] = rng.pick(others).textClass;
    }
  }

  return {
    id,
    word,
    ink,
    buttonOrder,
    distractorTints,
    timeLimitMs: getPromptTimeLimitMs(level),
  };
}

const ShapeSwatch: React.FC<{ shape: ColorDef['shape']; hex: string }> = ({ shape, hex }) => {
  switch (shape) {
    case 'circle':
      return (
        <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" aria-hidden="true">
          <circle cx="8" cy="8" r="6" fill={hex} />
        </svg>
      );
    case 'square':
      return (
        <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" aria-hidden="true">
          <rect x="2.5" y="2.5" width="11" height="11" rx="2" fill={hex} />
        </svg>
      );
    case 'triangle':
      return (
        <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" aria-hidden="true">
          <path d="M8 2L14.5 13.5H1.5L8 2Z" fill={hex} />
        </svg>
      );
    case 'diamond':
      return (
        <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" aria-hidden="true">
          <path d="M8 1.5L14.5 8L8 14.5L1.5 8L8 1.5Z" fill={hex} />
        </svg>
      );
    case 'hex':
      return (
        <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" aria-hidden="true">
          <polygon points="8,1.5 14,4.8 14,11.2 8,14.5 2,11.2 2,4.8" fill={hex} />
        </svg>
      );
    case 'cross':
      return (
        <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" aria-hidden="true">
          <path d="M6 2H10V6H14V10H10V14H6V10H2V6H6V2Z" fill={hex} />
        </svg>
      );
  }
};

export const StroopReflexGame: React.FC<MiniGameProps> = ({
  seed,
  paused,
  level,
  onRecordAction,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const trialCounterRef = useRef(1);
  const [trial, setTrial] = useState<StroopTrial>(() => createTrial(seed, level, 1));
  const [feedback, setFeedback] = useState<{ key: ColorKey | 'TIMEOUT'; ok: boolean } | null>(null);
  const [shakeWord, setShakeWord] = useState(false);
  const [paceRatio, setPaceRatio] = useState(1);

  const correctProgressRef = useRef(0);
  const promptShownAtRef = useRef<number>(performance.now());
  const pausedDurationRef = useRef<number>(0);
  const pauseStartedAtRef = useRef<number | null>(null);
  const lockedRef = useRef(false);
  const paceElapsedRef = useRef(0);

  useEffect(() => {
    if (paused) {
      pauseStartedAtRef.current = performance.now();
    } else if (pauseStartedAtRef.current !== null) {
      pausedDurationRef.current += performance.now() - pauseStartedAtRef.current;
      pauseStartedAtRef.current = null;
    }
  }, [paused]);

  const advanceTrial = useCallback(
    (nextLevel: number, prevInk: ColorKey) => {
      trialCounterRef.current += 1;
      setTrial(createTrial(seed, nextLevel, trialCounterRef.current, prevInk));
      setFeedback(null);
      setShakeWord(false);
      setPaceRatio(1);
      paceElapsedRef.current = 0;
      promptShownAtRef.current = performance.now();
      pausedDurationRef.current = 0;
      lockedRef.current = false;
    },
    [seed]
  );

  useEffect(() => {
    if (paused || !trial.timeLimitMs || lockedRef.current) return;

    const limit = trial.timeLimitMs;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (lockedRef.current) return;
      const dt = Math.min(now - lastTime, 50);
      lastTime = now;
      paceElapsedRef.current += dt;
      const remaining = Math.max(0, 1 - paceElapsedRef.current / limit);
      setPaceRatio(remaining);

      if (paceElapsedRef.current >= limit) {
        lockedRef.current = true;
        setFeedback({ key: 'TIMEOUT', ok: false });
        setShakeWord(true);
        onRecordAction({
          correct: false,
          basePoints: 0,
          popupLabel: isBn ? 'সময় শেষ' : 'Too slow',
        });
        window.setTimeout(() => {
          advanceTrial(level, trial.ink.key);
        }, 220);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, trial, level, isBn, onRecordAction, advanceTrial]);

  const handleAnswer = useCallback(
    (chosenKey: ColorKey) => {
      if (paused || lockedRef.current) return;
      lockedRef.current = true;

      const reactionMs = Math.max(
        90,
        Math.round(performance.now() - promptShownAtRef.current - pausedDurationRef.current)
      );
      const isCorrect = chosenKey === trial.ink.key;

      setFeedback({ key: chosenKey, ok: isCorrect });
      if (!isCorrect) {
        setShakeWord(true);
      }

      let levelDelta = 0;
      let popupLabel: string | undefined;
      if (isCorrect) {
        correctProgressRef.current += 1;
        if (correctProgressRef.current % 6 === 0) {
          levelDelta = 1;
          popupLabel = isBn ? `লেভেল ${level + 1}` : `Level ${level + 1}`;
        }
      }

      const speedBonus = isCorrect ? Math.max(0, Math.round((1450 - reactionMs) / 20)) : 0;
      onRecordAction({
        correct: isCorrect,
        basePoints: isCorrect ? 80 + level * 8 + speedBonus : 0,
        reactionMs: isCorrect ? reactionMs : undefined,
        levelDelta,
        popupLabel: isCorrect ? popupLabel : isBn ? 'ভুল রঙ' : 'Wrong ink',
      });

      const nextLevel = Math.max(1, level + levelDelta);
      window.setTimeout(() => {
        advanceTrial(nextLevel, trial.ink.key);
      }, isCorrect ? 125 : 220);
    },
    [paused, trial, level, isBn, onRecordAction, advanceTrial]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused) return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < trial.buttonOrder.length && trial.buttonOrder[idx]) {
        e.preventDefault();
        handleAnswer(trial.buttonOrder[idx].key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paused, trial, handleAnswer]);

  const modeCaption = isBn
    ? level >= 8
      ? `৬-রঙ টার্বো · ${(trial.timeLimitMs! / 1000).toFixed(1)} সে`
      : level >= 6
        ? '৬-রঙ অদলবদল + বিভ্রান্তি'
        : level >= 4
          ? 'অদলবদল + রঙের বিভ্রান্তি'
          : level >= 3
            ? 'মিশ্র মিল-অমিল'
            : 'সাধারণ'
    : level >= 8
      ? `6-Color Turbo · ${(trial.timeLimitMs! / 1000).toFixed(1)}s limit`
      : level >= 6
        ? '6-Color Shuffled + Ink Distraction'
        : level >= 4
          ? 'Shuffled + Ink Distraction'
          : level >= 3
            ? 'Mixed Congruence'
            : 'Standard';

  return (
    <div className="flex w-full max-w-lg flex-col items-center justify-center px-2">
      <div className="mb-3 flex w-full items-center justify-between gap-2 text-xs sm:text-sm">
        <span className="font-medium text-slate-200">
          {isBn ? 'শব্দের নয়, কালির রঙটি বাছুন' : 'Select the ink color'}
        </span>
        <span className="truncate text-emerald-300/90">{modeCaption}</span>
      </div>

      {/* Word Stimulus Stage */}
      <div
        className={`relative flex h-40 w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0D1422] px-6 sm:h-48 ${
          shakeWord ? 'animate-lumen-shake border-rose-500/50' : ''
        }`}
      >
        <div
          key={trial.id}
          className="font-display animate-lumen-pop select-none text-5xl font-extrabold tracking-tight sm:text-6xl"
          style={{ color: trial.ink.hex }}
        >
          {isBn ? trial.word.labelBn : trial.word.key}
        </div>

        {/* Speed threshold bar for Level 8+ */}
        {trial.timeLimitMs && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-slate-900">
            <div
              className={`h-full origin-left ${paceRatio < 0.35 ? 'bg-rose-400' : 'bg-emerald-400'}`}
              style={{ transform: `scaleX(${paceRatio})` }}
            />
          </div>
        )}
      </div>

      {/* 2x2 or 2x3 Color Response Grid */}
      <div className="mt-5 grid w-full grid-cols-2 gap-3 sm:gap-3.5">
        {trial.buttonOrder.map((color, idx) => {
          const isFeedbackTarget = feedback?.key === color.key;
          let stateClasses =
            'border-slate-800/90 bg-[#121C2E] hover:border-slate-700 hover:bg-[#17243B]';
          if (isFeedbackTarget) {
            stateClasses = feedback.ok
              ? 'border-emerald-400 bg-emerald-400/15 scale-[0.98]'
              : 'border-rose-400 bg-rose-500/20 scale-[0.98]';
          }

          const labelColorClass = trial.distractorTints
            ? trial.distractorTints[color.key]
            : 'text-slate-100';

          return (
            <button
              key={color.key}
              type="button"
              disabled={paused}
              onClick={() => handleAnswer(color.key)}
              className={`group flex min-h-[60px] items-center justify-between rounded-xl border px-4 py-3 text-left transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 sm:min-h-[68px] sm:px-5 ${stateClasses}`}
            >
              <div className="flex items-center gap-3">
                {level < 4 && <ShapeSwatch shape={color.shape} hex={color.hex} />}
                <span className={`font-display text-lg font-bold tracking-tight sm:text-xl ${labelColorClass}`}>
                  {isBn ? color.labelBn : color.label}
                </span>
              </div>
              <span className="font-mono-tabular hidden text-xs text-slate-500 sm:inline">
                {idx + 1}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
