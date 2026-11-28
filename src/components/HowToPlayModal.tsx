import React, { useEffect, useState } from 'react';
import { Check, MousePointerClick, Play, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { GameId, GameMeta, Language } from '../types/game';
import { getLocalizedGame } from '../utils/i18n';
import { GameGlyph } from './BrandMark';

interface HowToPlayModalProps {
  game: GameMeta;
  inActiveGame: boolean;
  onClose: () => void;
}

/* ---------------- Animated Mini-Demos (1 per game, EN + BN) ---------------- */

const PatternMatrixDemo: React.FC<{ lang: Language }> = ({ lang }) => {
  const isBn = lang === 'bn';
  const [step, setStep] = useState(0);
  const targets = [1, 4, 8];

  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % 7), 750);
    return () => window.clearInterval(id);
  }, []);

  const isMemorize = step <= 1;
  const tappedCount = step >= 3 ? Math.min(3, step - 2) : 0;
  const isCleared = step === 6;

  return (
    <div className="flex flex-col items-center">
      <div className="mb-2.5 text-center text-xs font-medium text-cyan-300">
        {isMemorize
          ? isBn
            ? '১. উজ্জ্বল ঘরগুলোর অবস্থান মনে রাখুন'
            : '1. Memorize the lit tiles'
          : isCleared
            ? isBn
              ? '৩. প্যাটার্ন মিলে গেছে · +180 পয়েন্ট'
              : '3. Pattern matched · +180 pts'
            : isBn
              ? '২. স্মৃতি থেকে সেই ঘরগুলোতে ট্যাপ করুন'
              : '2. Tap the exact tiles from memory'}
      </div>
      <div className="grid w-36 grid-cols-3 gap-1.5 rounded-xl border border-slate-800 bg-[#0A101C] p-2">
        {Array.from({ length: 9 }, (_, i) => {
          const targetIdx = targets.indexOf(i);
          const isLit = isMemorize && targetIdx !== -1;
          const isTapped = !isMemorize && targetIdx !== -1 && targetIdx < tappedCount;
          const isActiveTap = !isMemorize && targetIdx === tappedCount - 1 && !isCleared;

          return (
            <div
              key={i}
              className={`relative flex aspect-square items-center justify-center rounded-lg border transition-all duration-200 ${
                isCleared && targetIdx !== -1
                  ? 'border-emerald-300 bg-emerald-400 text-slate-950'
                  : isLit || isTapped
                    ? 'border-cyan-300 bg-cyan-400/90 text-slate-950'
                    : 'border-slate-800 bg-[#152033]'
              }`}
            >
              {isLit && <span className="h-2 w-2 rotate-45 rounded-[1px] bg-slate-950/75" />}
              {isTapped && <Check className="h-3.5 w-3.5 stroke-[2.6]" />}
              {isActiveTap && (
                <MousePointerClick className="absolute -right-1.5 -bottom-1.5 h-4 w-4 text-white drop-shadow" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const StroopReflexDemo: React.FC<{ lang: Language }> = ({ lang }) => {
  const isBn = lang === 'bn';
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % 3), 1150);
    return () => window.clearInterval(id);
  }, []);

  const options = [
    { label: isBn ? 'লাল' : 'Red', hex: '#FB7185', isCorrect: true },
    { label: isBn ? 'নীল' : 'Blue', hex: '#38BDF8', isCorrect: false },
    { label: isBn ? 'সবুজ' : 'Green', hex: '#34D399', isCorrect: false },
    { label: isBn ? 'হলুদ' : 'Yellow', hex: '#FBBF24', isCorrect: false },
  ];

  return (
    <div className="flex w-full max-w-xs flex-col items-center">
      <div className="mb-2.5 text-center text-xs font-medium text-emerald-300">
        {step === 0
          ? isBn
            ? 'লেখা আছে "নীল", কিন্তু কালির রঙ লাল'
            : 'Word says BLUE, but ink is RED'
          : step === 1
            ? isBn
              ? 'শব্দ নয় — "লাল" বাটনে ট্যাপ করুন'
              : 'Ignore the word — tap RED'
            : isBn
              ? 'সঠিক রঙ মিলেছে · +115 পয়েন্ট'
              : 'Correct ink match · +115 pts'}
      </div>

      <div className="flex h-16 w-full items-center justify-center rounded-xl border border-slate-800 bg-[#0A101C]">
        <span className="font-display text-3xl font-extrabold tracking-tight text-rose-400">
          {isBn ? 'নীল' : 'BLUE'}
        </span>
      </div>

      <div className="mt-2.5 grid w-full grid-cols-2 gap-2">
        {options.map((opt) => {
          const highlighted = opt.isCorrect && step >= 1;
          return (
            <div
              key={opt.label}
              className={`relative flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold transition-all duration-200 ${
                highlighted && step === 2
                  ? 'border-emerald-400 bg-emerald-400/20 text-emerald-200 scale-[0.98]'
                  : highlighted
                    ? 'border-rose-400/90 bg-rose-400/15 text-slate-50 shadow-[0_0_16px_rgba(251,113,133,0.28)]'
                    : 'border-slate-800 bg-[#131D30] text-slate-400'
              }`}
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: opt.hex }}
              />
              <span>{opt.label}</span>
              {highlighted && (
                <MousePointerClick className="ml-auto h-3.5 w-3.5 text-emerald-300" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const QuickMathDemo: React.FC<{ lang: Language }> = ({ lang }) => {
  const isBn = lang === 'bn';
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % 3), 1150);
    return () => window.clearInterval(id);
  }, []);

  const choices = [48, 50, 52, 56];

  return (
    <div className="flex w-full max-w-xs flex-col items-center">
      <div className="mb-2.5 text-center text-xs font-medium text-amber-300">
        {step === 0
          ? isBn
            ? 'দ্রুত হিসাব করুন: 6 × 7 = 42, + 8 = 50'
            : 'Calculate quickly: 6 × 7 = 42, + 8 = 50'
          : step === 1
            ? isBn
              ? '50-এ ট্যাপ করুন (বা কী ২ চাপুন)'
              : 'Tap 50 (or press key 2)'
            : isBn
              ? 'সঠিক উত্তর · +140 পয়েন্ট · ×1.5 গুণিতক'
              : 'Correct · +140 pts · ×1.5 streak'}
      </div>

      <div className="flex h-16 w-full items-center justify-center rounded-xl border border-slate-800 bg-[#0A101C]">
        <span className="font-mono-tabular text-2xl font-bold text-slate-50">(6 × 7) + 8</span>
      </div>

      <div className="mt-2.5 grid w-full grid-cols-2 gap-2">
        {choices.map((val) => {
          const isTarget = val === 50;
          const active = isTarget && step >= 1;
          return (
            <div
              key={val}
              className={`flex items-center justify-between rounded-lg border px-3 py-2 font-mono-tabular text-sm font-bold transition-all duration-200 ${
                active && step === 2
                  ? 'border-emerald-400 bg-emerald-400/20 text-emerald-200'
                  : active
                    ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                    : 'border-slate-800 bg-[#131D30] text-slate-400'
              }`}
            >
              <span>{val}</span>
              {active && <Check className="h-3.5 w-3.5 text-emerald-300" />}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const SequenceTrailDemo: React.FC<{ lang: Language }> = ({ lang }) => {
  const isBn = lang === 'bn';
  const [step, setStep] = useState(1);

  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s % 5) + 1), 850);
    return () => window.clearInterval(id);
  }, []);

  const nodes = [
    { label: '1', x: 20, y: 74 },
    { label: '2', x: 42, y: 26 },
    { label: '3', x: 76, y: 66 },
    { label: '4', x: 80, y: 24 },
  ];

  const completed = Math.min(4, step);
  const done = step === 5;

  return (
    <div className="flex w-full max-w-xs flex-col items-center">
      <div className="mb-2.5 text-center text-xs font-medium text-sky-300">
        {done
          ? isBn
            ? 'ধারা সম্পন্ন · নতুন লেভেল!'
            : 'Trail complete · Level up!'
          : isBn
            ? `ছোট থেকে বড় ক্রমে ট্যাপ করুন · পরবর্তী: ${Math.min(4, completed)}`
            : `Tap in ascending order · Next: ${Math.min(4, completed)}`}
      </div>

      <div className="relative h-36 w-full rounded-xl border border-slate-800 bg-[#0A101C]">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {completed >= 2 && (
            <polyline
              fill="none"
              stroke={done ? '#34D399' : '#38BDF8'}
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={nodes
                .slice(0, completed)
                .map((n) => `${n.x},${n.y}`)
                .join(' ')}
            />
          )}
        </svg>

        {nodes.map((n, idx) => {
          const isHit = idx < completed;
          const isCurrent = idx === completed - 1 && !done;
          return (
            <div
              key={n.label}
              style={{ left: `${n.x}%`, top: `${n.y}%` }}
              className={`font-mono-tabular absolute flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg border text-sm font-bold transition-all duration-200 ${
                done
                  ? 'border-emerald-300 bg-emerald-400 text-slate-950'
                  : isHit
                    ? 'border-sky-400 bg-sky-400/25 text-sky-200'
                    : 'border-slate-700 bg-[#152238] text-slate-300'
              }`}
            >
              {n.label}
              {isCurrent && (
                <MousePointerClick className="absolute -right-2 -bottom-2 h-4 w-4 text-white drop-shadow" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const DualNBackDemo: React.FC<{ lang: Language }> = ({ lang }) => {
  const isBn = lang === 'bn';
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % 4), 1150);
    return () => window.clearInterval(id);
  }, []);

  const litPos = step === 1 ? 6 : 2;
  const isMatchStep = step >= 2;

  return (
    <div className="flex w-full max-w-xs flex-col items-center">
      <div className="mb-2.5 text-center text-xs font-medium text-violet-300">
        {step === 0 &&
          (isBn ? 'ধাপ ১: উপরে-ডানে জ্বলে উঠেছে (মনে রাখুন)' : 'Step 1: Top-right lights up (remember)')}
        {step === 1 &&
          (isBn ? 'ধাপ ২: নিচে-বামে জ্বলে উঠেছে' : 'Step 2: Bottom-left lights up')}
        {step === 2 &&
          (isBn
            ? 'ধাপ ৩: আবার উপরে-ডানে — ধাপ ১-এর সাথে মিলেছে!'
            : 'Step 3: Top-right again — matches Step 1!')}
        {step === 3 &&
          (isBn ? '"মিল আছে" ট্যাপ করুন · +160 পয়েন্ট' : 'Tap MATCH · +160 pts')}
      </div>

      <div className="flex items-center gap-4">
        <div className="grid w-28 grid-cols-3 gap-1.5 rounded-xl border border-slate-800 bg-[#0A101C] p-2">
          {Array.from({ length: 9 }, (_, i) => {
            const lit = i === litPos;
            return (
              <div
                key={i}
                className={`flex aspect-square items-center justify-center rounded-md border transition-all duration-200 ${
                  lit
                    ? step === 3
                      ? 'border-emerald-300 bg-emerald-400 text-slate-950'
                      : 'border-violet-300 bg-violet-400 text-slate-950'
                    : 'border-slate-800 bg-[#152033]'
                }`}
              >
                {lit && step === 3 && <Check className="h-3.5 w-3.5 stroke-[2.6]" />}
              </div>
            );
          })}
        </div>

        <div className="flex flex-col gap-2">
          <div className="font-mono-tabular text-[11px] text-slate-400">
            <div>{isBn ? '১: উপরে-ডানে' : '1: Top-Right'}</div>
            <div>{isBn ? '২: নিচে-বামে' : '2: Bottom-Left'}</div>
            <div className={isMatchStep ? 'font-semibold text-violet-300' : 'text-slate-600'}>
              {isBn ? '৩: উপরে-ডানে' : '3: Top-Right'}
            </div>
          </div>

          <div
            className={`relative flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-all duration-200 ${
              step === 3
                ? 'border-emerald-400 bg-emerald-400/20 text-emerald-200 scale-[0.98]'
                : step === 2
                  ? 'border-violet-400 bg-violet-400/20 text-violet-100 shadow-[0_0_16px_rgba(167,139,250,0.3)]'
                  : 'border-slate-800 bg-[#131D30] text-slate-500'
            }`}
          >
            <span>{isBn ? 'মিল আছে' : 'MATCH'}</span>
            {isMatchStep && <MousePointerClick className="h-3.5 w-3.5 text-emerald-300" />}
          </div>
        </div>
      </div>
    </div>
  );
};

const LogicDeductorDemo: React.FC<{ lang: Language }> = ({ lang }) => {
  const isBn = lang === 'bn';
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % 3), 1200);
    return () => window.clearInterval(id);
  }, []);

  const opts = isBn ? ['ক', 'খ', 'গ'] : ['A', 'B', 'C'];
  const answer = isBn ? 'গ' : 'C';

  return (
    <div className="flex w-full max-w-xs flex-col items-center">
      <div className="mb-2.5 text-center text-xs font-medium text-teal-300">
        {step === 0
          ? isBn
            ? 'ধারা অনুসরণ করুন: ক > খ > গ'
            : 'Follow the chain: A > B > C'
          : step === 1
            ? isBn
              ? 'ক ও খ বাদ দিন — গ সবচেয়ে ছোট'
              : 'Eliminate A and B — C is smallest'
            : isBn
              ? 'সঠিক যুক্তি · +150 পয়েন্ট'
              : 'Correct deduction · +150 pts'}
      </div>

      <div className="w-full rounded-xl border border-slate-800 bg-[#0A101C] px-4 py-3 text-left text-xs font-semibold text-slate-200">
        <div>{isBn ? '১. ক > খ' : '1. A > B'}</div>
        <div className="mt-1">{isBn ? '২. খ > গ' : '2. B > C'}</div>
        <div className="mt-1.5 text-[11px] font-normal text-slate-400">
          {isBn ? 'সবচেয়ে ছোট কে?' : 'Who is smallest?'}
        </div>
      </div>

      <div className="mt-2.5 grid w-full grid-cols-3 gap-2">
        {opts.map((opt) => {
          const eliminated = step >= 1 && opt !== answer;
          const selected = step >= 2 && opt === answer;
          return (
            <div
              key={opt}
              className={`flex items-center justify-center gap-1 rounded-lg border py-2 text-sm font-bold transition-all duration-200 ${
                selected
                  ? 'border-emerald-400 bg-emerald-400/20 text-emerald-200'
                  : eliminated
                    ? 'border-slate-800/60 bg-slate-900/40 text-slate-600 line-through'
                    : 'border-slate-800 bg-[#131D30] text-slate-200'
              }`}
            >
              <span>{opt}</span>
              {selected && <Check className="h-3.5 w-3.5 text-emerald-300" />}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const OddOneOutDemo: React.FC<{ lang: Language }> = ({ lang }) => {
  const isBn = lang === 'bn';
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % 3), 1150);
    return () => window.clearInterval(id);
  }, []);

  const oddIdx = 5;

  return (
    <div className="flex flex-col items-center">
      <div className="mb-2.5 text-center text-xs font-medium text-rose-300">
        {step === 0
          ? isBn
            ? 'উল্টো দিকের চিহ্নটি খুঁজে বের করুন'
            : 'Scan the grid for the rotated chevron'
          : step === 1
            ? isBn
              ? '৬ নম্বর ঘরটি নিচের দিকে ঘোরানো — ট্যাপ করুন!'
              : 'Tile #6 points down — tap it!'
            : isBn
              ? 'ভিন্ন টাইল পাওয়া গেছে · নতুন লেভেল!'
              : 'Odd tile found · Level up!'}
      </div>

      <div className="grid w-36 grid-cols-3 gap-1.5 rounded-xl border border-slate-800 bg-[#0A101C] p-2">
        {Array.from({ length: 9 }, (_, i) => {
          const isOdd = i === oddIdx;
          const spotted = isOdd && step >= 1;
          return (
            <div
              key={i}
              className={`relative flex aspect-square items-center justify-center rounded-lg border transition-all duration-200 ${
                spotted && step === 2
                  ? 'border-emerald-400 bg-emerald-400/20'
                  : spotted
                    ? 'border-rose-400 bg-rose-500/20 shadow-[0_0_14px_rgba(251,113,133,0.3)]'
                    : 'border-slate-800 bg-[#141E30]'
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                style={{ transform: isOdd ? 'rotate(180deg)' : 'rotate(0deg)' }}
                aria-hidden="true"
              >
                <path
                  d="M6 15L12 8L18 15"
                  fill="none"
                  stroke={spotted && step === 2 ? '#34D399' : '#FB7185'}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {spotted && (
                <MousePointerClick className="absolute -right-1.5 -bottom-1.5 h-4 w-4 text-white drop-shadow" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const ChimpGridDemo: React.FC<{ lang: Language }> = ({ lang }) => {
  const isBn = lang === 'bn';
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % 6), 900);
    return () => window.clearInterval(id);
  }, []);

  // 3x2 grid placing numbers 1..4 on indices 0, 2, 3, 5
  const cellToNum: Record<number, number> = { 0: 1, 2: 3, 3: 2, 5: 4 };
  const isPeek = step === 0;
  const clearedUpTo = step; // step 1 taps 1 (hides 2..4), step 2 taps 2, step 3 taps 3, step 4 taps 4, step 5 cleared!
  const isCleared = step >= 4;

  return (
    <div className="flex flex-col items-center">
      <div className="mb-2.5 text-center text-xs font-medium text-emerald-300">
        {isPeek
          ? isBn
            ? '১. সংখ্যা ১ থেকে ৪-এর অবস্থান মনে রাখুন'
            : '1. Snapshot numbers 1 to 4 on the grid'
          : step === 1
            ? isBn
              ? '২. ১ ট্যাপ করলেই বাকিগুলো ঢেকে যাবে!'
              : '2. Tapping 1 hides 2–4 behind glowing cards!'
            : isCleared
              ? isBn
                ? '৪. নিখুঁত ফটোগ্রাফিক স্মৃতি · নতুন লেভেল!'
                : '4. Flawless recall · Level up!'
              : isBn
                ? `৩. স্মৃতি থেকে #${step + 1} ট্যাপ করুন`
                : `3. Tap hidden #${step + 1} from memory`}
      </div>

      <div className="grid w-40 grid-cols-3 gap-1.5 rounded-xl border border-slate-800 bg-[#0A101C] p-2">
        {Array.from({ length: 6 }, (_, idx) => {
          const num = cellToNum[idx];
          if (!num) {
            return (
              <div
                key={idx}
                className="aspect-square rounded-lg border border-slate-800/50 bg-[#0D1524]"
              />
            );
          }

          const cleared = num <= clearedUpTo;
          const hidden = !isPeek && !cleared;
          const isActiveTap = num === step && step >= 1 && step <= 4;

          return (
            <div
              key={idx}
              className={`font-mono-tabular relative flex aspect-square items-center justify-center rounded-lg border text-sm font-bold transition-all duration-200 ${
                cleared
                  ? isCleared
                    ? 'border-emerald-300 bg-emerald-400/25 text-emerald-200'
                    : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : hidden
                    ? 'border-emerald-300/90 bg-gradient-to-br from-emerald-400 to-cyan-400 text-slate-950 shadow-[0_0_14px_rgba(52,211,153,0.3)]'
                    : num === 1
                      ? 'border-cyan-300 bg-cyan-400/20 text-cyan-100'
                      : 'border-slate-700 bg-[#152238] text-slate-100'
              }`}
            >
              {hidden ? (
                <span className="h-2 w-2 rotate-45 rounded-[1px] bg-slate-950/50" />
              ) : (
                <span>{num}</span>
              )}
              {isActiveTap && (
                <MousePointerClick className="absolute -right-1.5 -bottom-1.5 h-4 w-4 text-white drop-shadow" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const LaserBounceDemo: React.FC<{ lang: Language }> = ({ lang }) => {
  const isBn = lang === 'bn';
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % 3), 1150);
    return () => window.clearInterval(id);
  }, []);

  // 3x3 mini grid: Emitter at (2,0) shooting RIGHT, Mirror at (2,2), Target Core at (0,2), Blocker wall at (1,1)
  // step 0: mirror is '\' (beam bounces down out of bounds)
  // step 1: tap mirror -> rotates to '/' -> beam bounces UP into Target Core!
  // step 2: Core charged emerald burst!
  const aligned = step >= 1;
  const charged = step === 2;

  return (
    <div className="flex flex-col items-center">
      <div className="mb-2.5 text-center text-xs font-medium text-cyan-300">
        {step === 0
          ? isBn
            ? '১. লেজারটি আয়নায় লেগে নিচে চলে যাচ্ছে'
            : '1. Beam misses core — tap the mirror to rotate 90°'
          : step === 1
            ? isBn
              ? '২. আয়না ঘোরানো মাত্র রশ্মি উপরে প্রতিফলিত হয়!'
              : '2. Mirror rotates to / — beam reflects straight up!'
            : isBn
              ? '৩. টার্গেট কোর চার্জড · +180 পয়েন্ট!'
              : '3. Target Core charged · +180 pts!'}
      </div>

      <div className="relative h-36 w-36 rounded-xl border border-slate-800 bg-[#0A101C] p-2">
        <div className="relative h-full w-full">
          <div className="grid h-full w-full grid-cols-3 grid-rows-3 gap-1.5">
            {Array.from({ length: 9 }, (_, i) => {
              const r = Math.floor(i / 3);
              const c = i % 3;
              const isEmitter = r === 2 && c === 0;
              const isTarget = r === 0 && c === 2;
              const isMirror = r === 2 && c === 2;
              const isWall = r === 1 && c === 1;

              if (isWall) {
                return (
                  <div
                    key={i}
                    className="rounded-md border border-slate-700/70 bg-[#050810]"
                  />
                );
              }
              if (isEmitter) {
                return (
                  <div
                    key={i}
                    className="flex items-center justify-center rounded-md border border-cyan-400/70 bg-cyan-500/20 text-[10px] font-bold text-cyan-200"
                  >
                    ▶
                  </div>
                );
              }
              if (isTarget) {
                return (
                  <div
                    key={i}
                    className={`flex items-center justify-center rounded-md border transition-all duration-200 ${
                      charged
                        ? 'border-emerald-300 bg-emerald-400/30 shadow-[0_0_16px_rgba(52,211,153,0.65)]'
                        : 'border-amber-400/75 bg-amber-400/15'
                    }`}
                  >
                    <span
                      className={`h-3 w-3 rounded-full border-2 ${
                        charged ? 'border-emerald-200 bg-emerald-300' : 'border-amber-300'
                      }`}
                    />
                  </div>
                );
              }
              if (isMirror) {
                return (
                  <div
                    key={i}
                    className={`relative flex items-center justify-center rounded-md border transition-all duration-200 ${
                      charged
                        ? 'border-emerald-300 bg-emerald-400/20'
                        : 'border-cyan-300/80 bg-cyan-400/15'
                    }`}
                  >
                    <div
                      className="flex h-full w-full items-center justify-center transition-transform duration-200"
                      style={{ transform: aligned ? 'rotate(0deg)' : 'rotate(90deg)' }}
                    >
                      <div className="h-[3px] w-[72%] -rotate-45 rounded-full bg-white shadow-[0_0_8px_#22D3EE]" />
                    </div>
                    {step === 1 && (
                      <MousePointerClick className="absolute -right-2 -bottom-2 h-4 w-4 text-white drop-shadow" />
                    )}
                  </div>
                );
              }
              return (
                <div
                  key={i}
                  className="rounded-md border border-slate-800/60 bg-[#10192A]"
                />
              );
            })}
          </div>

          <svg
            viewBox="0 0 300 300"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <polyline
              fill="none"
              stroke={charged ? '#34D399' : '#22D3EE'}
              strokeOpacity="0.4"
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={aligned ? '75,250 250,250 250,50' : '75,250 250,250 250,295'}
            />
            <polyline
              fill="none"
              stroke={charged ? '#A7F3D0' : '#E0F2FE'}
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={aligned ? '75,250 250,250 250,50' : '75,250 250,250 250,295'}
            />
            <circle cx="250" cy="250" r="8" fill="#FFFFFF" />
            {charged && <circle cx="250" cy="50" r="18" fill="#34D399" fillOpacity="0.55" />}
          </svg>
        </div>
      </div>
    </div>
  );
};

const DemoForGame: React.FC<{ gameId: GameId; lang: Language }> = ({ gameId, lang }) => {
  switch (gameId) {
    case 'pattern-matrix':
      return <PatternMatrixDemo lang={lang} />;
    case 'stroop-reflex':
      return <StroopReflexDemo lang={lang} />;
    case 'quick-math':
      return <QuickMathDemo lang={lang} />;
    case 'sequence-trail':
      return <SequenceTrailDemo lang={lang} />;
    case 'dual-n-back':
      return <DualNBackDemo lang={lang} />;
    case 'logic-deductor':
      return <LogicDeductorDemo lang={lang} />;
    case 'odd-one-out':
      return <OddOneOutDemo lang={lang} />;
    case 'chimp-grid':
      return <ChimpGridDemo lang={lang} />;
    case 'laser-bounce':
      return <LaserBounceDemo lang={lang} />;
  }
};

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({
  game,
  inActiveGame,
  onClose,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const copy = getLocalizedGame(game.id, lang);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#060911]/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-play-title"
      onClick={onClose}
    >
      <div
        className="animate-lumen-enter my-auto w-full max-w-md rounded-2xl border border-slate-800 bg-[#0F1625] p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <GameGlyph gameId={game.id} className="h-10 w-10 shrink-0" />
            <div>
              <p className="text-xs text-slate-400">
                {copy.domain}
                {inActiveGame ? (isBn ? ' · সময় বিরতিতে' : ' · Timer paused') : ''}
              </p>
              <h2
                id="how-to-play-title"
                className="font-display mt-0.5 text-lg font-bold tracking-tight text-slate-50 sm:text-xl"
              >
                {isBn ? `কীভাবে খেলবেন: ${copy.title}` : `How to Play: ${copy.title}`}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isBn ? 'নির্দেশিকা বন্ধ করুন' : 'Close instructions'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400 transition-colors hover:border-slate-700 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 2-Sentence Clear Explanation */}
        <div className="mt-4 space-y-2 text-sm leading-relaxed text-slate-300">
          <p>{copy.howToPlay[0]}</p>
          <p className="text-slate-400">{copy.howToPlay[1]}</p>
        </div>

        {/* Live Animated Mini-Demo */}
        <div className="mt-5 flex min-h-[210px] w-full items-center justify-center rounded-xl border border-slate-800/90 bg-[#0B111E] px-4 py-5">
          <DemoForGame gameId={game.id} lang={lang} />
        </div>

        {/* Action Button */}
        <div className="mt-5">
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition-transform duration-150 hover:bg-cyan-300 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 whitespace-nowrap"
          >
            {inActiveGame && <Play className="h-4 w-4 fill-current" />}
            <span>
              {inActiveGame
                ? isBn
                  ? 'বুঝেছি / পুনরায় শুরু'
                  : 'Got It / Resume'
                : isBn
                  ? 'বুঝেছি'
                  : 'Got It'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
