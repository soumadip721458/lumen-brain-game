import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Language, MiniGameProps } from '../../types/game';
import { SeededRandom } from '../../utils/rng';

type MathTierKind =
  | 'add-sub'
  | 'core'
  | 'mul-div'
  | 'extended'
  | 'two-step'
  | 'powers'
  | 'missing'
  | 'compound'
  | 'high-div';

interface MathQuestion {
  id: number;
  expression: string;
  answer: number;
  choices: number[];
  tierKind: MathTierKind;
  tierNum?: number;
}

function getTierLabel(kind: MathTierKind, tierNum: number | undefined, lang: Language): string {
  const isBn = lang === 'bn';
  switch (kind) {
    case 'add-sub':
      return isBn ? 'যোগ ও বিয়োগ' : 'Addition & Subtraction';
    case 'core':
      return isBn ? 'মৌলিক গণিত' : 'Core Arithmetic';
    case 'mul-div':
      return isBn ? 'গুণ ও ভাগ' : 'Multiplication & Division';
    case 'extended':
      return isBn ? 'মানসিক গণিত' : 'Extended Mental Math';
    case 'two-step':
      return isBn ? 'দুই-ধাপের হিসাব' : 'Two-Step Operations';
    case 'powers':
      return isBn ? `বর্গ ও যোগ-বিয়োগ · ধাপ ${tierNum ?? 1}` : `Powers & Offsets · Tier ${tierNum ?? 1}`;
    case 'missing':
      return isBn ? `অজানা সংখ্যা · ধাপ ${tierNum ?? 1}` : `Missing Operand · Tier ${tierNum ?? 1}`;
    case 'compound':
      return isBn ? `যৌগিক গুণফল · ধাপ ${tierNum ?? 1}` : `Compound Products · Tier ${tierNum ?? 1}`;
    case 'high-div':
      return isBn ? `উচ্চ ভাগ · ধাপ ${tierNum ?? 1}` : `High Division · Tier ${tierNum ?? 1}`;
  }
}

function buildChoices(rng: SeededRandom, answer: number, level: number): number[] {
  const set = new Set<number>([answer]);
  const offsets =
    level >= 7
      ? [-10, -4, -3, -2, -1, 1, 2, 3, 4, 10, -20, 20]
      : [-12, -10, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 10, 12];

  let safety = 0;
  while (set.size < 4 && safety < 60) {
    safety += 1;
    const offset = rng.pick(offsets);
    const candidate = answer + offset;
    if (candidate >= 0 || answer < 0) {
      set.add(candidate);
    }
  }

  let fallback = 1;
  while (set.size < 4) {
    set.add(answer + fallback);
    fallback += 1;
  }

  return rng.shuffle(Array.from(set));
}

function generateMathQuestion(seed: string, level: number, id: number): MathQuestion {
  const rng = new SeededRandom(`${seed}:math:${id}`);
  let expression = '';
  let answer = 0;
  let tierKind: MathTierKind = 'add-sub';
  let tierNum: number | undefined;

  if (level <= 1) {
    const add = rng.next() < 0.55;
    if (add) {
      const a = rng.int(4, 18);
      const b = rng.int(3, 15);
      expression = `${a} + ${b}`;
      answer = a + b;
    } else {
      const a = rng.int(10, 25);
      const b = rng.int(3, a - 1);
      expression = `${a} − ${b}`;
      answer = a - b;
    }
  } else if (level === 2) {
    tierKind = 'core';
    const roll = rng.next();
    if (roll < 0.4) {
      const a = rng.int(3, 9);
      const b = rng.int(3, 9);
      expression = `${a} × ${b}`;
      answer = a * b;
    } else if (roll < 0.72) {
      const a = rng.int(14, 42);
      const b = rng.int(8, 29);
      expression = `${a} + ${b}`;
      answer = a + b;
    } else {
      const a = rng.int(24, 55);
      const b = rng.int(7, a - 4);
      expression = `${a} − ${b}`;
      answer = a - b;
    }
  } else if (level === 3) {
    tierKind = 'mul-div';
    const roll = rng.next();
    if (roll < 0.42) {
      const divisor = rng.int(3, 12);
      const quotient = rng.int(3, 12);
      expression = `${divisor * quotient} ÷ ${divisor}`;
      answer = quotient;
    } else if (roll < 0.8) {
      const a = rng.int(4, 12);
      const b = rng.int(4, 12);
      expression = `${a} × ${b}`;
      answer = a * b;
    } else {
      const a = rng.int(35, 79);
      const b = rng.int(14, 48);
      expression = `${a} + ${b}`;
      answer = a + b;
    }
  } else if (level === 4) {
    tierKind = 'extended';
    const roll = rng.next();
    if (roll < 0.35) {
      const a = rng.int(12, 19);
      const b = rng.int(4, 9);
      expression = `${a} × ${b}`;
      answer = a * b;
    } else if (roll < 0.7) {
      const divisor = rng.int(4, 14);
      const quotient = rng.int(6, 15);
      expression = `${divisor * quotient} ÷ ${divisor}`;
      answer = quotient;
    } else {
      const a = rng.int(52, 98);
      const b = rng.int(18, a - 11);
      expression = `${a} − ${b}`;
      answer = a - b;
    }
  } else if (level <= 6) {
    tierKind = 'two-step';
    const roll = rng.next();
    if (roll < 0.48) {
      const a = rng.int(4, 12 + (level - 5) * 2);
      const b = rng.int(3, 9);
      const c = rng.int(5, 28);
      if (rng.next() < 0.6) {
        expression = `(${a} × ${b}) + ${c}`;
        answer = a * b + c;
      } else {
        const sub = Math.min(c, a * b - 2);
        expression = `(${a} × ${b}) − ${sub}`;
        answer = a * b - sub;
      }
    } else {
      const divisor = rng.int(3, 12);
      const quotient = rng.int(5, 16);
      const c = rng.int(6, 30);
      expression = `(${divisor * quotient} ÷ ${divisor}) + ${c}`;
      answer = quotient + c;
    }
  } else {
    const tier = level - 6;
    tierNum = tier;
    const scale = Math.min(40, tier * 2);
    const roll = rng.next();

    if (roll < 0.28) {
      tierKind = 'powers';
      const base = rng.int(5 + Math.min(8, Math.floor(tier / 2)), 11 + Math.min(14, tier));
      const offset = rng.int(6, 20 + scale);
      if (rng.next() < 0.55) {
        expression = `${base}² + ${offset}`;
        answer = base * base + offset;
      } else {
        const sub = Math.min(offset, base * base - 4);
        expression = `${base}² − ${sub}`;
        answer = base * base - sub;
      }
    } else if (roll < 0.56) {
      tierKind = 'missing';
      const factor = rng.int(4, 12 + Math.min(10, Math.floor(tier / 2)));
      const missing = rng.int(5, 14 + Math.min(16, tier));
      if (rng.next() < 0.5) {
        expression = `? × ${factor} = ${factor * missing}`;
        answer = missing;
      } else {
        const addend = rng.int(18, 45 + scale * 2);
        const total = addend + missing + rng.int(10, 35);
        expression = `${addend} + ? = ${total}`;
        answer = total - addend;
      }
    } else if (roll < 0.82) {
      tierKind = 'compound';
      const a = rng.int(5, 11 + Math.min(8, Math.floor(tier / 2)));
      const b = rng.int(3, 9);
      const c = rng.int(3, 8 + Math.min(6, Math.floor(tier / 2)));
      const d = rng.int(2, 7);
      if (rng.next() < 0.55 || a * b <= c * d) {
        expression = `(${a} × ${b}) + (${c} × ${d})`;
        answer = a * b + c * d;
      } else {
        expression = `(${a} × ${b}) − (${c} × ${d})`;
        answer = a * b - c * d;
      }
    } else {
      tierKind = 'high-div';
      const divisor = rng.int(6, 15 + Math.min(10, Math.floor(tier / 2)));
      const quotient = rng.int(8, 16 + Math.min(20, tier));
      const bonus = rng.int(4, 18 + scale);
      expression = `(${divisor * quotient} ÷ ${divisor}) + ${bonus}`;
      answer = quotient + bonus;
    }
  }

  return {
    id,
    expression,
    answer,
    choices: buildChoices(rng, answer, level),
    tierKind,
    tierNum,
  };
}

export const QuickMathGame: React.FC<MiniGameProps> = ({
  seed,
  paused,
  level,
  onRecordAction,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const questionCounterRef = useRef(1);
  const [question, setQuestion] = useState<MathQuestion>(() => generateMathQuestion(seed, level, 1));
  const [feedback, setFeedback] = useState<{ value: number; ok: boolean } | null>(null);
  const [shakeStage, setShakeStage] = useState(false);

  const solvedCountRef = useRef(0);
  const shownAtRef = useRef<number>(performance.now());
  const pausedDurationRef = useRef<number>(0);
  const pauseStartedAtRef = useRef<number | null>(null);
  const lockedRef = useRef(false);

  useEffect(() => {
    if (paused) {
      pauseStartedAtRef.current = performance.now();
    } else if (pauseStartedAtRef.current !== null) {
      pausedDurationRef.current += performance.now() - pauseStartedAtRef.current;
      pauseStartedAtRef.current = null;
    }
  }, [paused]);

  const handleSelect = useCallback(
    (choice: number) => {
      if (paused || lockedRef.current) return;
      lockedRef.current = true;

      const reactionMs = Math.max(
        110,
        Math.round(performance.now() - shownAtRef.current - pausedDurationRef.current)
      );
      const isCorrect = choice === question.answer;

      setFeedback({ value: choice, ok: isCorrect });
      if (!isCorrect) {
        setShakeStage(true);
      }

      let levelDelta = 0;
      let popupLabel: string | undefined;
      if (isCorrect) {
        solvedCountRef.current += 1;
        if (solvedCountRef.current % 4 === 0) {
          levelDelta = 1;
          popupLabel = isBn ? `লেভেল ${level + 1}` : `Level ${level + 1}`;
        }
      }

      const speedBonus = isCorrect ? Math.max(0, Math.round((2500 - reactionMs) / 28)) : 0;
      onRecordAction({
        correct: isCorrect,
        basePoints: isCorrect ? 85 + level * 16 + speedBonus : 0,
        reactionMs: isCorrect ? reactionMs : undefined,
        levelDelta,
        popupLabel: isCorrect
          ? popupLabel
          : isBn
            ? `সঠিক উত্তর: ${question.answer}`
            : `Answer: ${question.answer}`,
      });

      const nextLevel = Math.max(1, level + levelDelta);
      window.setTimeout(() => {
        questionCounterRef.current += 1;
        setQuestion(generateMathQuestion(seed, nextLevel, questionCounterRef.current));
        setFeedback(null);
        setShakeStage(false);
        shownAtRef.current = performance.now();
        pausedDurationRef.current = 0;
        lockedRef.current = false;
      }, isCorrect ? 135 : 270);
    },
    [paused, question, level, seed, isBn, onRecordAction]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused) return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < 4 && question.choices[idx] !== undefined) {
        e.preventDefault();
        handleSelect(question.choices[idx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paused, question, handleSelect]);

  const isLongExpression = question.expression.length >= 15;

  return (
    <div className="flex w-full max-w-lg flex-col items-center justify-center px-2">
      <div className="mb-3 flex w-full items-center justify-between gap-2 text-xs sm:text-sm">
        <span className="font-medium text-slate-200">
          {isBn ? 'যত দ্রুত সম্ভব সমাধান করুন' : 'Solve as fast as you can'}
        </span>
        <span className="truncate text-amber-300/90">
          {getTierLabel(question.tierKind, question.tierNum, lang)}
        </span>
      </div>

      {/* Equation Display */}
      <div
        className={`flex h-44 w-full items-center justify-center rounded-2xl border border-slate-800/90 bg-[#0D1422] px-4 sm:h-52 sm:px-6 ${
          shakeStage ? 'animate-lumen-shake border-rose-500/50' : ''
        }`}
      >
        <div
          key={question.id}
          className={`font-mono-tabular animate-lumen-pop select-none text-center font-bold tracking-tight text-slate-50 ${
            isLongExpression ? 'text-2xl sm:text-4xl' : 'text-4xl sm:text-5xl'
          }`}
        >
          {question.expression}
        </div>
      </div>

      {/* 4 Multiple Choice Buttons */}
      <div className="mt-5 grid w-full grid-cols-2 gap-3 sm:gap-4">
        {question.choices.map((choice, idx) => {
          const isPicked = feedback?.value === choice;
          const isTrueAnswer = feedback && !feedback.ok && choice === question.answer;

          let stateClasses =
            'border-slate-800/90 bg-[#121C2E] text-slate-100 hover:border-amber-400/50 hover:bg-[#17243B]';
          if (isPicked) {
            stateClasses = feedback.ok
              ? 'border-emerald-400 bg-emerald-400/15 text-emerald-200 scale-[0.98]'
              : 'border-rose-400 bg-rose-500/20 text-rose-200 scale-[0.98]';
          } else if (isTrueAnswer) {
            stateClasses = 'border-emerald-400/70 bg-emerald-400/10 text-emerald-200';
          }

          return (
            <button
              key={`${question.id}-${choice}`}
              type="button"
              disabled={paused}
              onClick={() => handleSelect(choice)}
              className={`flex min-h-[66px] items-center justify-between rounded-xl border px-5 py-3.5 transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 sm:min-h-[76px] ${stateClasses}`}
            >
              <span className="font-mono-tabular text-2xl font-bold sm:text-3xl">{choice}</span>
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
