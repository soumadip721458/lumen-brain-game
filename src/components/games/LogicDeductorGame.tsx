import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { MiniGameProps } from '../../types/game';
import { SeededRandom } from '../../utils/rng';

type ShapeKind = 'circle' | 'square' | 'triangle' | 'diamond';
type FillKind = 'solid' | 'hollow';
type ToneKind = 'cyan' | 'emerald' | 'amber' | 'rose';

interface VisualToken {
  shape: ShapeKind;
  fill: FillKind;
  tone: ToneKind;
  hasDot: boolean;
}

interface BilingualText {
  en: string;
  bn: string;
}

interface LogicChoice {
  id: string;
  label: BilingualText;
  visual?: VisualToken;
}

interface LogicPuzzle {
  id: number;
  category: BilingualText;
  premises: BilingualText[];
  question: BilingualText;
  choices: LogicChoice[];
  correctId: string;
}

const TONE_HEX: Record<ToneKind, string> = {
  cyan: '#22D3EE',
  emerald: '#34D399',
  amber: '#FBBF24',
  rose: '#FB7185',
};

const TONE_NAME: Record<ToneKind, BilingualText> = {
  cyan: { en: 'Cyan', bn: 'সায়ান' },
  emerald: { en: 'Emerald', bn: 'সবুজ' },
  amber: { en: 'Amber', bn: 'হলুদ' },
  rose: { en: 'Rose', bn: 'গোলাপি' },
};

const SHAPE_NAME: Record<ShapeKind, BilingualText> = {
  circle: { en: 'Circle', bn: 'বৃত্ত' },
  square: { en: 'Square', bn: 'বর্গ' },
  triangle: { en: 'Triangle', bn: 'ত্রিভুজ' },
  diamond: { en: 'Diamond', bn: 'ডায়মন্ড' },
};

const FILL_NAME: Record<FillKind, BilingualText> = {
  solid: { en: 'solid', bn: 'ভরাট' },
  hollow: { en: 'hollow', bn: 'ফাঁকা' },
};

const SYMBOL_SETS: Array<Array<BilingualText>> = [
  [
    { en: 'A', bn: 'ক' },
    { en: 'B', bn: 'খ' },
    { en: 'C', bn: 'গ' },
    { en: 'D', bn: 'ঘ' },
    { en: 'E', bn: 'ঙ' },
  ],
  [
    { en: 'K', bn: 'চ' },
    { en: 'M', bn: 'ছ' },
    { en: 'P', bn: 'জ' },
    { en: 'R', bn: 'ঝ' },
    { en: 'T', bn: 'ট' },
  ],
  [
    { en: 'W', bn: 'প' },
    { en: 'X', bn: 'ফ' },
    { en: 'Y', bn: 'ব' },
    { en: 'Z', bn: 'ভ' },
    { en: 'V', bn: 'ম' },
  ],
  [
    { en: 'Aria', bn: 'আরিয়া' },
    { en: 'Bram', bn: 'রাহুল' },
    { en: 'Cora', bn: 'তানিয়া' },
    { en: 'Dax', bn: 'নাবিল' },
    { en: 'Elin', bn: 'মিরা' },
  ],
  [
    { en: 'Nova', bn: 'নভা' },
    { en: 'Opal', bn: 'অপার' },
    { en: 'Quin', bn: 'কিরণ' },
    { en: 'Sora', bn: 'সৌরভ' },
    { en: 'Taro', bn: 'তারা' },
  ],
];

const COMPARATORS = [
  {
    isSymbol: true,
    verbEn: '>',
    verbBn: '>',
    highEn: 'largest',
    highBn: 'সবচেয়ে বড়',
    lowEn: 'smallest',
    lowBn: 'সবচেয়ে ছোট',
    secondHighEn: '2nd largest',
    secondHighBn: 'দ্বিতীয় সর্বোচ্চ',
    secondLowEn: '2nd smallest',
    secondLowBn: 'দ্বিতীয় সর্বনিম্ন',
  },
  {
    isSymbol: false,
    verbEn: 'is taller than',
    verbBn: 'এর চেয়ে লম্বা',
    highEn: 'tallest',
    highBn: 'সবচেয়ে লম্বা',
    lowEn: 'shortest',
    lowBn: 'সবচেয়ে খাটো',
    secondHighEn: '2nd tallest',
    secondHighBn: 'দ্বিতীয় লম্বা',
    secondLowEn: '2nd shortest',
    secondLowBn: 'দ্বিতীয় খাটো',
  },
  {
    isSymbol: false,
    verbEn: 'is faster than',
    verbBn: 'এর চেয়ে দ্রুত',
    highEn: 'fastest',
    highBn: 'সবচেয়ে দ্রুত',
    lowEn: 'slowest',
    lowBn: 'সবচেয়ে ধীর',
    secondHighEn: '2nd fastest',
    secondHighBn: 'দ্বিতীয় দ্রুততম',
    secondLowEn: '2nd slowest',
    secondLowBn: 'দ্বিতীয় ধীরতম',
  },
  {
    isSymbol: false,
    verbEn: 'scores higher than',
    verbBn: 'এর চেয়ে বেশি স্কোর করেছে',
    highEn: 'highest',
    highBn: 'সর্বোচ্চ স্কোরার',
    lowEn: 'lowest',
    lowBn: 'সর্বনিম্ন স্কোরার',
    secondHighEn: '2nd highest',
    secondHighBn: 'দ্বিতীয় সর্বোচ্চ',
    secondLowEn: '2nd lowest',
    secondLowBn: 'দ্বিতীয় সর্বনিম্ন',
  },
];

function generateOrderingPuzzle(rng: SeededRandom, level: number, id: number): LogicPuzzle {
  const count = level >= 6 ? 4 : level >= 3 ? 4 : 3;
  const pool = rng.shuffle(rng.pick(SYMBOL_SETS)).slice(0, count);
  const comp = rng.pick(COMPARATORS);

  // True descending order: pool[0] > pool[1] > pool[2] (> pool[3])
  const relations: BilingualText[] = [];
  for (let i = 0; i < count - 1; i++) {
    if (level >= 4 && comp.isSymbol && rng.next() < 0.45) {
      relations.push({
        en: `${pool[i + 1].en} < ${pool[i].en}`,
        bn: `${pool[i + 1].bn} < ${pool[i].bn}`,
      });
    } else if (comp.isSymbol) {
      relations.push({
        en: `${pool[i].en} > ${pool[i + 1].en}`,
        bn: `${pool[i].bn} > ${pool[i + 1].bn}`,
      });
    } else {
      relations.push({
        en: `${pool[i].en} ${comp.verbEn} ${pool[i + 1].en}`,
        bn: `${pool[i].bn}, ${pool[i + 1].bn}-${comp.verbBn}`,
      });
    }
  }

  const premises = level >= 2 ? rng.shuffle(relations) : relations;

  let targetIdx = 0;
  let question: BilingualText = {
    en: `Which one is ${comp.highEn}?`,
    bn: `কে ${comp.highBn}?`,
  };

  if (count === 3) {
    const roll = rng.int(0, 2);
    if (roll === 0) {
      targetIdx = 0;
      question = { en: `Which one is ${comp.highEn}?`, bn: `সবচেয়ে এগিয়ে (${comp.highBn}) কে?` };
    } else if (roll === 1) {
      targetIdx = 2;
      question = { en: `Which one is ${comp.lowEn}?`, bn: `${comp.lowBn} কে?` };
    } else {
      targetIdx = 1;
      question = { en: 'Which one is in the middle?', bn: 'মাঝখানে কে আছে?' };
    }
  } else {
    const roll = rng.int(0, 3);
    if (roll === 0) {
      targetIdx = 0;
      question = { en: `Which one is ${comp.highEn}?`, bn: `${comp.highBn} কে?` };
    } else if (roll === 1) {
      targetIdx = 3;
      question = { en: `Which one is ${comp.lowEn}?`, bn: `${comp.lowBn} কে?` };
    } else if (roll === 2) {
      targetIdx = 1;
      question = { en: `Which one is ${comp.secondHighEn}?`, bn: `${comp.secondHighBn} কে?` };
    } else {
      targetIdx = 2;
      question = { en: `Which one is ${comp.secondLowEn}?`, bn: `${comp.secondLowBn} কে?` };
    }
  }

  const correctId = pool[targetIdx].en;
  const choices = rng.shuffle(pool).map((item) => ({ id: item.en, label: item }));

  return {
    id,
    category:
      count === 4
        ? { en: '4-Step Deduction', bn: '৪-ধাপের যুক্তি' }
        : { en: 'Order Deduction', bn: 'ক্রম বিশ্লেষণ' },
    premises,
    question,
    choices,
    correctId,
  };
}

function generateVisualRulePuzzle(rng: SeededRandom, level: number, id: number): LogicPuzzle {
  const shapes: ShapeKind[] = ['circle', 'square', 'triangle', 'diamond'];
  const fills: FillKind[] = ['solid', 'hollow'];
  const tones: ToneKind[] = ['cyan', 'emerald', 'amber', 'rose'];
  const useDot = level >= 4;

  const target: VisualToken = {
    shape: rng.pick(shapes),
    fill: rng.pick(fills),
    tone: rng.pick(tones),
    hasDot: useDot ? rng.next() < 0.5 : false,
  };

  const distractors: VisualToken[] = [];
  const otherShapes = shapes.filter((s) => s !== target.shape);
  const otherTones = tones.filter((t) => t !== target.tone);
  const altFill: FillKind = target.fill === 'solid' ? 'hollow' : 'solid';

  distractors.push({
    shape: rng.pick(otherShapes),
    fill: target.fill,
    tone: target.tone,
    hasDot: target.hasDot,
  });

  distractors.push({
    shape: target.shape,
    fill: altFill,
    tone: target.tone,
    hasDot: target.hasDot,
  });

  if (useDot && rng.next() < 0.55) {
    distractors.push({
      shape: target.shape,
      fill: target.fill,
      tone: target.tone,
      hasDot: !target.hasDot,
    });
  } else {
    distractors.push({
      shape: target.shape,
      fill: target.fill,
      tone: rng.pick(otherTones),
      hasDot: target.hasDot,
    });
  }

  const premises: BilingualText[] = [];
  const eliminatedShape = distractors[0].shape;
  if (rng.next() < 0.55) {
    premises.push({
      en: `Not a ${SHAPE_NAME[eliminatedShape].en.toLowerCase()}`,
      bn: `${SHAPE_NAME[eliminatedShape].bn} নয়`,
    });
  } else {
    premises.push({
      en: `Must be a ${SHAPE_NAME[target.shape].en.toLowerCase()}`,
      bn: `অবশ্যই ${SHAPE_NAME[target.shape].bn} হতে হবে`,
    });
  }

  premises.push({
    en: `Must be ${FILL_NAME[target.fill].en}`,
    bn: `অবশ্যই ${FILL_NAME[target.fill].bn} হতে হবে`,
  });

  if (distractors[2].tone !== target.tone) {
    if (rng.next() < 0.55) {
      premises.push({
        en: `Not ${TONE_NAME[distractors[2].tone].en.toLowerCase()}`,
        bn: `${TONE_NAME[distractors[2].tone].bn} রঙ নয়`,
      });
    } else {
      premises.push({
        en: `Must be ${TONE_NAME[target.tone].en.toLowerCase()}`,
        bn: `অবশ্যই ${TONE_NAME[target.tone].bn} রঙের হতে হবে`,
      });
    }
  } else {
    premises.push(
      target.hasDot
        ? { en: 'Must have a center dot', bn: 'মাঝে বিন্দু থাকতে হবে' }
        : { en: 'No center dot', bn: 'মাঝে কোনো বিন্দু নেই' }
    );
  }

  const allTokens = [
    { id: 'target', token: target },
    { id: 'd1', token: distractors[0] },
    { id: 'd2', token: distractors[1] },
    { id: 'd3', token: distractors[2] },
  ];

  const choices: LogicChoice[] = rng.shuffle(allTokens).map((item) => ({
    id: item.id,
    label: {
      en: `${TONE_NAME[item.token.tone].en} ${FILL_NAME[item.token.fill].en} ${SHAPE_NAME[item.token.shape].en}`,
      bn: `${TONE_NAME[item.token.tone].bn} ${FILL_NAME[item.token.fill].bn} ${SHAPE_NAME[item.token.shape].bn}`,
    },
    visual: item.token,
  }));

  return {
    id,
    category: { en: 'Visual Rule Elimination', bn: 'আকৃতির নিয়ম বিশ্লেষণ' },
    premises: rng.shuffle(premises),
    question: {
      en: 'Tap the tile matching every rule',
      bn: 'সব শর্ত মেনে চলে এমন আকৃতিটি বাছুন',
    },
    choices,
    correctId: 'target',
  };
}

function generateNumberConstraintPuzzle(rng: SeededRandom, level: number, id: number): LogicPuzzle {
  const scale = Math.min(90, level * 8);
  const divisor = rng.pick([3, 4, 5, 6, 7]);
  const multMin = Math.max(3, Math.floor((12 + scale) / divisor));
  const target = divisor * rng.int(multMin, multMin + 6);
  const isEven = target % 2 === 0;
  const threshold = target - rng.int(2, 7);

  const d1 = target - divisor * rng.int(2, 3);
  const d2 = target + (isEven ? 1 : -1);
  const d3 = target + 2;

  const set = new Set<number>([target, d1, d2, d3]);
  let bump = 3;
  while (set.size < 4) {
    const c = target + bump;
    if (c % divisor !== 0) set.add(c);
    bump += 1;
  }

  const premises = rng.shuffle<BilingualText>([
    { en: `Greater than ${threshold}`, bn: `${threshold}-এর চেয়ে বড়` },
    { en: `Divisible by ${divisor}`, bn: `${divisor} দ্বারা নিঃশেষে বিভাজ্য` },
    isEven
      ? { en: 'Must be even', bn: 'অবশ্যই জোড় সংখ্যা' }
      : { en: 'Must be odd', bn: 'অবশ্যই বিজোড় সংখ্যা' },
  ]);

  const choices = rng
    .shuffle(Array.from(set))
    .map((n) => ({ id: String(n), label: { en: String(n), bn: String(n) } }));

  return {
    id,
    category: { en: 'Constraint Deduction', bn: 'সংখ্যার শর্ত বিশ্লেষণ' },
    premises,
    question: {
      en: 'Which number satisfies all rules?',
      bn: 'কোন সংখ্যাটি সব শর্ত পূরণ করে?',
    },
    choices,
    correctId: String(target),
  };
}

function generateSyllogismPuzzle(rng: SeededRandom, id: number): LogicPuzzle {
  const pairs: Array<Array<BilingualText>> = [
    [
      { en: 'Blips', bn: 'তারকা' },
      { en: 'Zors', bn: 'নক্ষত্র' },
      { en: 'Kels', bn: 'গ্রহ' },
    ],
    [
      { en: 'Nodes', bn: 'নোড' },
      { en: 'Sparks', bn: 'রশ্মি' },
      { en: 'Cores', bn: 'কেন্দ্র' },
    ],
    [
      { en: 'Axons', bn: 'সংকেত' },
      { en: 'Pulses', bn: 'তরঙ্গ' },
      { en: 'Gates', bn: 'দ্বার' },
    ],
    [
      { en: 'Lenses', bn: 'লেন্স' },
      { en: 'Prisms', bn: 'প্রিজম' },
      { en: 'Beams', bn: 'আলো' },
    ],
    [
      { en: 'Quarks', bn: 'কণা' },
      { en: 'Bosons', bn: 'শক্তি' },
      { en: 'Fields', bn: 'ক্ষেত্র' },
    ],
  ];
  const [A, B, C] = rng.pick(pairs);
  const roll = rng.int(0, 2);

  if (roll === 0) {
    const opts: LogicChoice[] = [
      { id: 'no', label: { en: `No ${A.en} are ${C.en}`, bn: `কোনো ${A.bn}-ই ${C.bn} নয়` } },
      { id: 'all', label: { en: `All ${C.en} are ${A.en}`, bn: `সব ${C.bn} হলো ${A.bn}` } },
      { id: 'some', label: { en: `Some ${A.en} are ${C.en}`, bn: `কিছু ${A.bn} হলো ${C.bn}` } },
    ];
    return {
      id,
      category: { en: 'Syllogism', bn: 'যুক্তিসিদ্ধান্ত' },
      premises: [
        { en: `All ${A.en} are ${B.en}.`, bn: `সব ${A.bn} হলো ${B.bn}।` },
        { en: `No ${B.en} are ${C.en}.`, bn: `কোনো ${B.bn}-ই ${C.bn} নয়।` },
      ],
      question: { en: 'What must be true?', bn: 'কোনটি অবশ্যই সত্য?' },
      choices: rng.shuffle(opts),
      correctId: 'no',
    };
  }

  if (roll === 1) {
    const opts: LogicChoice[] = [
      { id: 'all', label: { en: `All ${A.en} are ${C.en}`, bn: `সব ${A.bn} হলো ${C.bn}` } },
      { id: 'none', label: { en: `No ${A.en} are ${C.en}`, bn: `কোনো ${A.bn}-ই ${C.bn} নয়` } },
      { id: 'rev', label: { en: `All ${C.en} are ${A.en}`, bn: `সব ${C.bn} হলো ${A.bn}` } },
    ];
    return {
      id,
      category: { en: 'Syllogism', bn: 'যুক্তিসিদ্ধান্ত' },
      premises: [
        { en: `All ${A.en} are ${B.en}.`, bn: `সব ${A.bn} হলো ${B.bn}।` },
        { en: `All ${B.en} are ${C.en}.`, bn: `সব ${B.bn} হলো ${C.bn}।` },
      ],
      question: { en: 'What must be true?', bn: 'কোনটি অবশ্যই সত্য?' },
      choices: rng.shuffle(opts),
      correctId: 'all',
    };
  }

  const opts: LogicChoice[] = [
    {
      id: 'notA',
      label: {
        en: `Item X is not one of the ${A.en}`,
        bn: `বস্তু X কোনো ${A.bn} নয়`,
      },
    },
    {
      id: 'isA',
      label: {
        en: `Item X is one of the ${A.en}`,
        bn: `বস্তু X একটি ${A.bn}`,
      },
    },
    {
      id: 'unknown',
      label: {
        en: `Item X is one of the ${B.en}`,
        bn: `বস্তু X একটি ${B.bn}`,
      },
    },
  ];
  return {
    id,
    category: { en: 'Contrapositive', bn: 'বিপরীত যুক্তি' },
    premises: [
      {
        en: `Every ${A.en.slice(0, -1)} is in ${B.en}.`,
        bn: `প্রতিটি ${A.bn}, ${B.bn}-এর অন্তর্ভুক্ত।`,
      },
      {
        en: `Item X is NOT in ${B.en}.`,
        bn: `বস্তু X, ${B.bn}-এর অন্তর্ভুক্ত নয়।`,
      },
    ],
    question: { en: 'What follows logically?', bn: 'যৌক্তিকভাবে কোনটি সঠিক?' },
    choices: rng.shuffle(opts),
    correctId: 'notA',
  };
}

function generateLogicPuzzle(seed: string, level: number, id: number): LogicPuzzle {
  const rng = new SeededRandom(`${seed}:logic:${id}`);
  const roll = rng.next();

  if (roll < 0.34) return generateOrderingPuzzle(rng, level, id);
  if (roll < 0.68) return generateVisualRulePuzzle(rng, level, id);
  if (roll < 0.86 || level >= 4) return generateNumberConstraintPuzzle(rng, level, id);
  return generateSyllogismPuzzle(rng, id);
}

const TokenGraphic: React.FC<{ token: VisualToken }> = ({ token }) => {
  const color = TONE_HEX[token.tone];
  const fill = token.fill === 'solid' ? color : 'none';
  const stroke = color;
  const strokeWidth = token.fill === 'hollow' ? 3 : 2;

  return (
    <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
      {token.shape === 'circle' && (
        <circle cx="24" cy="24" r="15" fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
      )}
      {token.shape === 'square' && (
        <rect
          x="10"
          y="10"
          width="28"
          height="28"
          rx="4"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      )}
      {token.shape === 'triangle' && (
        <polygon
          points="24,8 40,37 8,37"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      )}
      {token.shape === 'diamond' && (
        <polygon
          points="24,7 41,24 24,41 7,24"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      )}
      {token.hasDot && (
        <circle
          cx="24"
          cy={token.shape === 'triangle' ? '28' : '24'}
          r="3.5"
          fill={token.fill === 'solid' ? '#080C14' : '#F8FAFC'}
        />
      )}
    </svg>
  );
};

export const LogicDeductorGame: React.FC<MiniGameProps> = ({
  seed,
  paused,
  level,
  onRecordAction,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const counterRef = useRef(1);
  const [puzzle, setPuzzle] = useState<LogicPuzzle>(() => generateLogicPuzzle(seed, level, 1));
  const [feedback, setFeedback] = useState<{ id: string; ok: boolean } | null>(null);
  const [shakeStage, setShakeStage] = useState(false);

  const solvedRef = useRef(0);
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
    (choiceId: string) => {
      if (paused || lockedRef.current) return;
      lockedRef.current = true;

      const reactionMs = Math.max(
        140,
        Math.round(performance.now() - shownAtRef.current - pausedDurationRef.current)
      );
      const isCorrect = choiceId === puzzle.correctId;

      setFeedback({ id: choiceId, ok: isCorrect });
      if (!isCorrect) setShakeStage(true);

      let levelDelta = 0;
      let popupLabel: string | undefined;
      if (isCorrect) {
        solvedRef.current += 1;
        if (solvedRef.current % 3 === 0) {
          levelDelta = 1;
          popupLabel = isBn ? `লেভেল ${level + 1}` : `Level ${level + 1}`;
        }
      }

      const speedBonus = isCorrect ? Math.max(0, Math.round((4000 - reactionMs) / 40)) : 0;
      onRecordAction({
        correct: isCorrect,
        basePoints: isCorrect ? 105 + level * 16 + speedBonus : 0,
        reactionMs: isCorrect ? reactionMs : undefined,
        levelDelta,
        popupLabel: isCorrect ? popupLabel : isBn ? 'ভুল যুক্তি' : 'Logic mismatch',
      });

      const nextLevel = Math.max(1, level + levelDelta);
      window.setTimeout(() => {
        counterRef.current += 1;
        setPuzzle(generateLogicPuzzle(seed, nextLevel, counterRef.current));
        setFeedback(null);
        setShakeStage(false);
        shownAtRef.current = performance.now();
        pausedDurationRef.current = 0;
        lockedRef.current = false;
      }, isCorrect ? 150 : 320);
    },
    [paused, puzzle, level, seed, isBn, onRecordAction]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused) return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < puzzle.choices.length && puzzle.choices[idx]) {
        e.preventDefault();
        handleSelect(puzzle.choices[idx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paused, puzzle, handleSelect]);

  const isVisualGrid = Boolean(puzzle.choices[0]?.visual);
  const gridColsClass =
    isVisualGrid || puzzle.choices.length === 4 ? 'grid-cols-2' : 'grid-cols-1';

  return (
    <div className="flex w-full max-w-lg flex-col items-center justify-center px-2">
      <div className="mb-3 flex w-full items-center justify-between gap-2 text-xs sm:text-sm">
        <span className="font-medium text-slate-200">{puzzle.question[lang]}</span>
        <span className="shrink-0 text-teal-300/90">{puzzle.category[lang]}</span>
      </div>

      {/* Premises Card */}
      <div
        key={puzzle.id}
        className={`animate-lumen-pop flex min-h-[148px] w-full flex-col justify-center gap-2 rounded-2xl border border-slate-800/90 bg-[#0D1422] px-5 py-5 sm:min-h-[164px] sm:px-6 ${
          shakeStage ? 'animate-lumen-shake border-rose-500/50' : ''
        }`}
      >
        {puzzle.premises.map((line, i) => (
          <div
            key={i}
            className="font-display flex items-baseline gap-2.5 text-base font-semibold leading-snug text-slate-100 sm:text-lg"
          >
            <span className="font-mono-tabular text-xs font-medium text-teal-400">
              {i + 1}.
            </span>
            <span>{line[lang]}</span>
          </div>
        ))}
      </div>

      {/* Choices */}
      <div className={`mt-5 grid w-full gap-3 ${gridColsClass}`}>
        {puzzle.choices.map((choice, idx) => {
          const isPicked = feedback?.id === choice.id;
          const isTrue = feedback && !feedback.ok && choice.id === puzzle.correctId;

          let stateClass =
            'border-slate-800/90 bg-[#121C2E] text-slate-100 hover:border-teal-400/55 hover:bg-[#17243B]';
          if (isPicked) {
            stateClass = feedback.ok
              ? 'border-emerald-400 bg-emerald-400/15 text-emerald-200 scale-[0.98]'
              : 'border-rose-400 bg-rose-500/20 text-rose-200 scale-[0.98]';
          } else if (isTrue) {
            stateClass = 'border-emerald-400/70 bg-emerald-400/10 text-emerald-200';
          }

          return (
            <button
              key={choice.id}
              type="button"
              disabled={paused}
              onClick={() => handleSelect(choice.id)}
              aria-label={choice.label[lang]}
              className={`flex min-h-[64px] items-center justify-between rounded-xl border px-4 py-3 text-left transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 sm:px-5 ${stateClass}`}
            >
              {choice.visual ? (
                <div className="flex flex-1 items-center justify-center py-1">
                  <TokenGraphic token={choice.visual} />
                </div>
              ) : (
                <span className="font-display text-base font-bold tracking-tight sm:text-lg">
                  {choice.label[lang]}
                </span>
              )}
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
