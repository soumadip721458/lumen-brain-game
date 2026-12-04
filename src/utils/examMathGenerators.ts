import type { ExamDifficulty, ExamQuestion, ExamTargetId } from './examBank';
import { SeededRandom } from './rng';

export type MathChapterId =
  | 'all'
  | 'percentage'
  | 'profit-loss'
  | 'discount'
  | 'simple-interest'
  | 'compound-interest'
  | 'ratio-proportion'
  | 'partnership'
  | 'average'
  | 'time-work'
  | 'pipes-cisterns'
  | 'time-speed-distance'
  | 'trains-boats'
  | 'number-system'
  | 'simplification'
  | 'algebra-age'
  | 'mensuration'
  | 'mixture-alligation';

export type CoreMathChapterId = Exclude<MathChapterId, 'all'>;

export interface MathChapterDef {
  id: MathChapterId;
  labelEn: string;
  labelBn: string;
}

export const MATH_CHAPTERS: readonly MathChapterDef[] = [
  { id: 'all', labelEn: 'All Chapters (Mixed)', labelBn: 'সব অধ্যায় একসাথে (মিক্সড)' },
  { id: 'percentage', labelEn: 'Percentage', labelBn: 'শতকরা' },
  { id: 'profit-loss', labelEn: 'Profit & Loss', labelBn: 'লাভ ও ক্ষতি' },
  { id: 'discount', labelEn: 'Discount', labelBn: 'ছাড় (Discount)' },
  { id: 'simple-interest', labelEn: 'Simple Interest', labelBn: 'সরল সুদ' },
  { id: 'compound-interest', labelEn: 'Compound Interest', labelBn: 'চক্রবৃদ্ধি সুদ' },
  { id: 'ratio-proportion', labelEn: 'Ratio & Proportion', labelBn: 'অনুপাত ও সমানুপাত' },
  { id: 'partnership', labelEn: 'Partnership', labelBn: 'অংশীদারিত্ব' },
  { id: 'average', labelEn: 'Average', labelBn: 'গড়' },
  { id: 'time-work', labelEn: 'Time & Work', labelBn: 'সময় ও কার্য' },
  { id: 'pipes-cisterns', labelEn: 'Pipes & Cisterns', labelBn: 'নল ও চৌবাচ্চা' },
  { id: 'time-speed-distance', labelEn: 'Time, Speed & Distance', labelBn: 'সময়, গতিবেগ ও দূরত্ব' },
  { id: 'trains-boats', labelEn: 'Trains & Boats', labelBn: 'ট্রেন ও নৌকা-স্রোত' },
  {
    id: 'number-system',
    labelEn: 'Number System & HCF/LCM',
    labelBn: 'সংখ্যা তত্ত্ব ও ল.সা.গু / গ.সা.গু',
  },
  { id: 'simplification', labelEn: 'Simplification & BODMAS', labelBn: 'সরলীকরণ (BODMAS)' },
  {
    id: 'algebra-age',
    labelEn: 'Algebra & Age Problems',
    labelBn: 'বীজগণিত ও বয়স সংক্রান্ত অঙ্ক',
  },
  { id: 'mensuration', labelEn: 'Mensuration & Geometry', labelBn: 'পরিমিতি ও জ্যামিতি' },
  { id: 'mixture-alligation', labelEn: 'Mixture & Alligation', labelBn: 'মিশ্রণ' },
];

export const CORE_MATH_CHAPTER_IDS: readonly CoreMathChapterId[] = MATH_CHAPTERS.filter(
  (c): c is MathChapterDef & { id: CoreMathChapterId } => c.id !== 'all'
).map((c) => c.id);

export function getMathChapterDef(id: MathChapterId): MathChapterDef {
  return MATH_CHAPTERS.find((c) => c.id === id) ?? MATH_CHAPTERS[0];
}

export type ExamMathTemplateId =
  | 'pct_inc_dec'
  | 'pct_value_compare'
  | 'pl_profit_loss_pct'
  | 'pl_sp_articles'
  | 'disc_successive'
  | 'disc_marked_price'
  | 'si_interest_or_rate'
  | 'si_amount_time'
  | 'ci_2yr_total'
  | 'ci_si_2yr_diff'
  | 'ratio_divide_amount'
  | 'ratio_coins'
  | 'ratio_income_expense'
  | 'ratio_proportion_mean'
  | 'partnership_profit'
  | 'avg_age_replacement'
  | 'avg_cricket_runs'
  | 'avg_consecutive'
  | 'tw_ab_together'
  | 'tw_efficiency_ratio'
  | 'tw_mdh_men_days'
  | 'tw_pipes_cisterns'
  | 'std_speed_dist_time'
  | 'std_relative_meeting'
  | 'std_train_pole'
  | 'std_train_platform'
  | 'std_boat_stream'
  | 'ns_divisibility'
  | 'ns_unit_digit'
  | 'ns_remainder'
  | 'ns_lcm_hcf'
  | 'simp_bodmas'
  | 'simp_roots_indices'
  | 'alg_reciprocal_identity'
  | 'alg_linear_age'
  | 'mens_2d_shapes'
  | 'mens_3d_solids'
  | 'mix_alligation';

export const CHAPTER_TEMPLATES: Record<CoreMathChapterId, readonly ExamMathTemplateId[]> = {
  percentage: ['pct_inc_dec', 'pct_value_compare'],
  'profit-loss': ['pl_profit_loss_pct', 'pl_sp_articles'],
  discount: ['disc_successive', 'disc_marked_price'],
  'simple-interest': ['si_interest_or_rate', 'si_amount_time'],
  'compound-interest': ['ci_2yr_total', 'ci_si_2yr_diff'],
  'ratio-proportion': [
    'ratio_divide_amount',
    'ratio_coins',
    'ratio_income_expense',
    'ratio_proportion_mean',
  ],
  partnership: ['partnership_profit'],
  average: ['avg_age_replacement', 'avg_cricket_runs', 'avg_consecutive'],
  'time-work': ['tw_ab_together', 'tw_efficiency_ratio', 'tw_mdh_men_days'],
  'pipes-cisterns': ['tw_pipes_cisterns'],
  'time-speed-distance': ['std_speed_dist_time', 'std_relative_meeting'],
  'trains-boats': ['std_train_pole', 'std_train_platform', 'std_boat_stream'],
  'number-system': ['ns_divisibility', 'ns_unit_digit', 'ns_remainder', 'ns_lcm_hcf'],
  simplification: ['simp_bodmas', 'simp_roots_indices'],
  'algebra-age': ['alg_reciprocal_identity', 'alg_linear_age'],
  mensuration: ['mens_2d_shapes', 'mens_3d_solids'],
  'mixture-alligation': ['mix_alligation'],
};

export const ALL_EXAM_MATH_TEMPLATES: readonly ExamMathTemplateId[] = Object.values(
  CHAPTER_TEMPLATES
).flat();

const RECENT_EXAM_MATH_KEY = 'lumen_recent_exam_math_templates_v1';
const RECENT_WINDOW_MAX = 16;
let recentMemoryFallback: ExamMathTemplateId[] = [];

const ALL_EXAMS: Exclude<ExamTargetId, 'all'>[] = ['ssc-gd', 'agniveer-gd', 'kp', 'wbp'];
const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBn(val: string | number): string {
  return String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

function fmtNum(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return Number(n.toFixed(2)).toString();
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

function hashSig(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function loadRecentExamMathTemplates(): ExamMathTemplateId[] {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const raw = window.sessionStorage.getItem(RECENT_EXAM_MATH_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (id): id is ExamMathTemplateId =>
              typeof id === 'string' &&
              (ALL_EXAM_MATH_TEMPLATES as readonly string[]).includes(id)
          );
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return [...recentMemoryFallback];
}

export function recordRecentExamMathTemplates(ids: ExamMathTemplateId[]): void {
  if (ids.length === 0) return;
  const current = loadRecentExamMathTemplates();
  const merged = [...current, ...ids].slice(-RECENT_WINDOW_MAX);
  recentMemoryFallback = merged;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(RECENT_EXAM_MATH_KEY, JSON.stringify(merged));
    }
  } catch {
    // ignore storage errors
  }
}

interface ChoiceSet {
  optionsEn: [string, string, string, string];
  optionsBn: [string, string, string, string];
  correctIndex: number;
}

function buildNumericChoices(
  rng: SeededRandom,
  answer: number,
  deltas: number[],
  opts?: {
    prefixEn?: string;
    prefixBn?: string;
    suffixEn?: string;
    suffixBn?: string;
    allowZero?: boolean;
    maxVal?: number;
    decimals?: number;
  }
): ChoiceSet {
  const prefixEn = opts?.prefixEn ?? '';
  const prefixBn = opts?.prefixBn ?? prefixEn;
  const suffixEn = opts?.suffixEn ?? '';
  const suffixBn = opts?.suffixBn ?? suffixEn;
  const allowZero = opts?.allowZero ?? false;
  const maxVal = opts?.maxVal;
  const decimals = opts?.decimals ?? 0;

  const roundVal = (v: number): number =>
    decimals > 0 ? Number(v.toFixed(decimals)) : Math.round(v);

  const isValid = (candidate: number): boolean =>
    (allowZero ? candidate >= 0 : candidate > 0) &&
    (maxVal === undefined || candidate <= maxVal);

  const cleanAnswer = roundVal(answer);
  const unique = new Set<number>([cleanAnswer]);

  for (const d of rng.shuffle(deltas)) {
    if (unique.size >= 4) break;
    const candidate = roundVal(cleanAnswer + d);
    if (isValid(candidate) && candidate !== cleanAnswer) {
      unique.add(candidate);
    }
  }

  let step = decimals > 0 ? 0.5 : 1;
  while (unique.size < 4 && step < 200) {
    const up = roundVal(cleanAnswer + step);
    if (!unique.has(up) && isValid(up)) {
      unique.add(up);
    }
    if (unique.size < 4) {
      const down = roundVal(cleanAnswer - step);
      if (!unique.has(down) && isValid(down)) {
        unique.add(down);
      }
    }
    step += decimals > 0 ? 0.5 : 1;
  }

  const ordered = rng.shuffle(Array.from(unique));
  const correctIndex = ordered.indexOf(cleanAnswer);

  const optionsEn = ordered.map(
    (v) => `${prefixEn}${fmtNum(v)}${suffixEn}`
  ) as [string, string, string, string];
  const optionsBn = ordered.map(
    (v) => `${prefixBn}${toBn(fmtNum(v))}${suffixBn}`
  ) as [string, string, string, string];

  return { optionsEn, optionsBn, correctIndex };
}

function makeQuestion(
  templateId: ExamMathTemplateId,
  difficulty: ExamDifficulty,
  questionEn: string,
  questionBn: string,
  choices: ChoiceSet,
  explanationEn: string,
  explanationBn: string
): ExamQuestion {
  return {
    id: `proc-math-${templateId}-${hashSig(`${questionEn}|${choices.optionsEn[choices.correctIndex]}`)}`,
    subject: 'math',
    templateId,
    difficulty,
    exams: ALL_EXAMS,
    questionEn,
    questionBn,
    optionsEn: choices.optionsEn,
    optionsBn: choices.optionsBn,
    correctIndex: choices.correctIndex,
    explanationEn,
    explanationBn,
  };
}

function generateSingleExamMath(
  templateId: ExamMathTemplateId,
  rng: SeededRandom,
  difficulty: ExamDifficulty
): ExamQuestion {
  switch (templateId) {
    /* ================================================================
     * CHAPTER 1: PERCENTAGE
     * ================================================================ */
    case 'pct_inc_dec': {
      const variant = difficulty === 'basic' ? rng.int(0, 1) : rng.int(0, 2);
      if (variant === 0) {
        const isInc = rng.next() < 0.55;
        const pct = rng.pick([5, 10, 12, 15, 20, 25, 30, 40]);
        const base = rng.int(4, difficulty === 'hard' ? 28 : 16) * 50;
        const delta = (base * pct) / 100;
        const ans = isInc ? base + delta : base - delta;
        const choices = buildNumericChoices(
          rng,
          ans,
          [-100, -50, -25, 25, 50, 75, 100],
          { prefixEn: '₹' }
        );
        return makeQuestion(
          templateId,
          difficulty,
          `The price of an item is ₹${base}. After a ${pct}% ${isInc ? 'increase' : 'decrease'}, what is the new price?`,
          `একটি পণ্যের দাম ₹${toBn(base)}। দাম ${toBn(pct)}% ${isInc ? 'বৃদ্ধি' : 'হ্রাস'} পেলে নতুন দাম কত হবে?`,
          choices,
          `Short Trick: ${pct}% of ${base} = ${delta}. New Price = ${base} ${isInc ? '+' : '−'} ${delta} = ₹${ans}.`,
          `শর্ট ট্রিক: ${toBn(base)}-এর ${toBn(pct)}% = ${toBn(delta)}। নতুন দাম = ${toBn(base)} ${isInc ? '+' : '−'} ${toBn(delta)} = ₹${toBn(ans)}।`
        );
      } else if (variant === 1) {
        const pairs: [number, number][] = [
          [20, 10],
          [25, 12],
          [30, 10],
          [40, 20],
          [50, 20],
          [30, 20],
          [50, 30],
          [60, 25],
        ];
        const [a, b] = rng.pick(pairs);
        const net = a - b - (a * b) / 100;
        const choices = buildNumericChoices(rng, net, [-4, -3, -2, 2, 3, 4, 6], {
          suffixEn: '%',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A salary is first increased by ${a}% and then decreased by ${b}%. What is the net percentage increase?`,
          `একজনের বেতন প্রথমে ${toBn(a)}% বাড়ানো হলো এবং পরে ${toBn(b)}% কমানো হলো। মোট শতকরা বৃদ্ধি কত?`,
          choices,
          `Short Trick: Net % = +a − b − (a×b)/100 = ${a} − ${b} − ${(a * b) / 100} = +${net}%.`,
          `শর্ট ট্রিক: মোট % পরিবর্তন = +a − b − (a×b)/১০০ = ${toBn(a)} − ${toBn(b)} − ${toBn((a * b) / 100)} = +${toBn(net)}%।`
        );
      } else {
        const a = rng.pick([10, 20, 30, 40, 50]);
        const lossPct = (a * a) / 100;
        const choices = buildNumericChoices(rng, lossPct, [-3, -2, -1, 1, 2, 3, 5], {
          suffixEn: '% decrease',
          suffixBn: '% হ্রাস',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A number is first increased by ${a}% and then decreased by ${a}%. What is the net percentage change?`,
          `একটি সংখ্যা প্রথমে ${toBn(a)}% বৃদ্ধি এবং পরে ${toBn(a)}% হ্রাস করা হলে মোট শতকরা পরিবর্তন কত?`,
          choices,
          `Short Trick: Equal +x% and −x% ALWAYS gives x²/100% decrease = ${a}²/100 = ${lossPct}% decrease.`,
          `শর্ট ট্রিক: সমান +x% এবং −x% হলে সর্বদা x²/১০০% হ্রাস হয় = ${toBn(a)}²/১০০ = ${toBn(lossPct)}% হ্রাস।`
        );
      }
    }

    case 'pct_value_compare': {
      const sub = rng.int(0, 2);
      if (sub === 0) {
        // Passing marks exam problem
        const passPct = rng.pick([30, 35, 40, 45]);
        const maxMarks = rng.pick([200, 300, 400, 500, 600, 800]);
        const passMarks = (maxMarks * passPct) / 100;
        const failBy = rng.int(2, 7) * 5;
        const scored = passMarks - failBy;
        const choices = buildNumericChoices(
          rng,
          maxMarks,
          [-150, -100, -50, 50, 100, 150, 200]
        );
        return makeQuestion(
          templateId,
          difficulty,
          `A student needs ${passPct}% marks to pass an exam. He gets ${scored} marks and fails by ${failBy} marks. Find the maximum marks.`,
          `একটি পরীক্ষায় পাস করতে ${toBn(passPct)}% নম্বর প্রয়োজন। এক ছাত্র ${toBn(scored)} নম্বর পেয়ে ${toBn(failBy)} নম্বরের জন্য ফেল করে। মোট পূর্ণমান কত?`,
          choices,
          `Short Trick: Passing marks = ${scored} + ${failBy} = ${passMarks} (${passPct}%). Max Marks = (${passMarks}/${passPct}) × 100 = ${maxMarks}.`,
          `শর্ট ট্রিক: পাস নম্বর = ${toBn(scored)} + ${toBn(failBy)} = ${toBn(passMarks)} (${toBn(passPct)}%)। মোট নম্বর = (${toBn(passMarks)}/${toBn(passPct)}) × ১০০ = ${toBn(maxMarks)}।`
        );
      } else if (sub === 1) {
        // If A is p% more than B, B is how much % less than A? (clean integer pairs)
        const pairs: [number, number][] = [
          [25, 20],
          [60, 37.5], // skip non-integer
          [100, 50],
          [50, 33.33], // skip
        ];
        void pairs;
        // Clean integer pairs: A is p% more => B is q% less: (25->20), (100->50); OR B is q% less => A is p% more: (20->25), (50->100), (60->150)
        // Better: X% of A + Y% of B
        const p1 = rng.pick([10, 15, 20, 25, 30, 40]);
        const n1 = rng.int(3, 14) * 20;
        const p2 = rng.pick([10, 20, 25, 30, 50]);
        const n2 = rng.int(3, 12) * 20;
        const ans = (p1 * n1) / 100 + (p2 * n2) / 100;
        const choices = buildNumericChoices(rng, ans, [-25, -15, -10, 10, 15, 20, 30]);
        return makeQuestion(
          templateId,
          difficulty,
          `Find the value of ${p1}% of ${n1} + ${p2}% of ${n2}.`,
          `${toBn(n1)}-এর ${toBn(p1)}% + ${toBn(n2)}-এর ${toBn(p2)}%-এর মান কত?`,
          choices,
          `Short Trick: (${p1}×${n1})/100 = ${(p1 * n1) / 100} and (${p2}×${n2})/100 = ${(p2 * n2) / 100}. Total = ${ans}.`,
          `শর্ট ট্রিক: (${toBn(p1)}×${toBn(n1)})/১০০ = ${toBn((p1 * n1) / 100)} এবং (${toBn(p2)}×${toBn(n2)})/১০০ = ${toBn((p2 * n2) / 100)}। যোগফল = ${toBn(ans)}।`
        );
      } else {
        // Population growth over 2 years at r%
        const r = rng.pick([5, 10, 20]);
        const basePop = r === 5 ? rng.pick([4000, 8000, 12000]) : rng.pick([2000, 5000, 8000, 10000, 15000]);
        const eff = 2 * r + (r * r) / 100;
        const finalPop = Math.round(basePop + (basePop * eff) / 100);
        const choices = buildNumericChoices(
          rng,
          finalPop,
          [-400, -200, -100, 100, 200, 300, 500]
        );
        return makeQuestion(
          templateId,
          difficulty,
          `The population of a town is ${basePop}. If it increases by ${r}% every year, what will be the population after 2 years?`,
          `একটি শহরের জনসংখ্যা ${toBn(basePop)}। প্রতি বছর ${toBn(r)}% হারে বৃদ্ধি পেলে ২ বছর পর জনসংখ্যা কত হবে?`,
          choices,
          `Short Trick: 2-year successive increase = ${r} + ${r} + (${r}×${r})/100 = ${eff}%. Population = ${basePop} + ${eff}% = ${finalPop}.`,
          `শর্ট ট্রিক: ২ বছরের ক্রমিক বৃদ্ধি = ${toBn(r)} + ${toBn(r)} + (${toBn(r)}×${toBn(r)})/১০০ = ${toBn(eff)}%। নতুন জনসংখ্যা = ${toBn(finalPop)}।`
        );
      }
    }

    /* ================================================================
     * CHAPTER 2: PROFIT & LOSS
     * ================================================================ */
    case 'pl_profit_loss_pct': {
      const findCp = rng.next() < 0.5;
      const pct = rng.pick([5, 10, 15, 20, 25, 30, 40]);
      const cp = rng.int(4, difficulty === 'hard' ? 22 : 14) * 50;
      const isProfit = rng.next() < 0.6;
      const sp = isProfit ? cp + (cp * pct) / 100 : cp - (cp * pct) / 100;

      if (!findCp) {
        const choices = buildNumericChoices(rng, pct, [-6, -5, -2, 2, 4, 5, 8], {
          suffixEn: '%',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A trader buys an article for ₹${cp} and sells it for ₹${sp}. Find the ${isProfit ? 'profit' : 'loss'} percentage.`,
          `একজন ব্যবসায়ী একটি জিনিস ₹${toBn(cp)}-এ কিনে ₹${toBn(sp)}-এ বিক্রি করেন। তাঁর শতকরা ${isProfit ? 'লাভ' : 'ক্ষতি'} কত?`,
          choices,
          `Short Trick: ${isProfit ? 'Profit' : 'Loss'} = ₹${Math.abs(sp - cp)}. % = (${Math.abs(sp - cp)}/${cp}) × 100 = ${pct}%.`,
          `শর্ট ট্রিক: ${isProfit ? 'লাভ' : 'ক্ষতি'} = ₹${toBn(Math.abs(sp - cp))}। শতকরা হার = (${toBn(Math.abs(sp - cp))}/${toBn(cp)}) × ১০০ = ${toBn(pct)}%।`
        );
      } else {
        const choices = buildNumericChoices(
          rng,
          cp,
          [-100, -50, -40, 40, 50, 80, 100],
          { prefixEn: '₹' }
        );
        return makeQuestion(
          templateId,
          difficulty,
          `By selling an article for ₹${sp}, a shopkeeper makes a ${pct}% ${isProfit ? 'profit' : 'loss'}. Find its cost price.`,
          `একটি জিনিস ₹${toBn(sp)}-এ বিক্রি করলে দোকানদারের ${toBn(pct)}% ${isProfit ? 'লাভ' : 'ক্ষতি'} হয়। জিনিসটির ক্রয়মূল্য কত?`,
          choices,
          `Short Trick: CP = SP × 100 / (100 ${isProfit ? '+' : '−'} ${pct}) = ${sp} × 100 / ${isProfit ? 100 + pct : 100 - pct} = ₹${cp}.`,
          `শর্ট ট্রিক: ক্রয়মূল্য = বিক্রয়মূল্য × ১০০ / (১০০ ${isProfit ? '+' : '−'} ${toBn(pct)}) = ${toBn(sp)} × ১০০ / ${toBn(isProfit ? 100 + pct : 100 - pct)} = ₹${toBn(cp)}।`
        );
      }
    }

    case 'pl_sp_articles': {
      const sub = rng.int(0, 1);
      if (sub === 0) {
        // CP of X articles = SP of Y articles -> Profit % = (X - Y)/Y * 100
        const pairs: [number, number, number][] = [
          [12, 10, 20],
          [15, 12, 25],
          [20, 16, 25],
          [25, 20, 25],
          [18, 15, 20],
          [30, 25, 20],
          [24, 20, 20],
          [15, 10, 50],
          [28, 20, 40],
          [22, 20, 10],
          [13, 10, 30],
        ];
        const [x, y, pct] = rng.pick(pairs);
        const choices = buildNumericChoices(rng, pct, [-8, -5, -4, 4, 5, 8, 10], {
          suffixEn: '%',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `If the cost price of ${x} articles is equal to the selling price of ${y} articles, find the profit percentage.`,
          `${toBn(x)}টি জিনিসের ক্রয়মূল্য ${toBn(y)}টি জিনিসের বিক্রয়মূল্যের সমান হলে শতকরা লাভ কত?`,
          choices,
          `Short Trick: Profit % = ((${x} − ${y}) / ${y}) × 100 = (${x - y}/${y}) × 100 = ${pct}%.`,
          `শর্ট ট্রিক: লাভ % = ((${toBn(x)} − ${toBn(y)}) / ${toBn(y)}) × ১০০ = (${toBn(x - y)}/${toBn(y)}) × ১০০ = ${toBn(pct)}%।`
        );
      } else {
        // Find Selling Price for target profit after initial loss/profit
        const cp = rng.int(4, 16) * 50;
        const lossPct = rng.pick([10, 15, 20]);
        const profitPct = rng.pick([10, 15, 20, 25, 30]);
        const sp1 = cp - (cp * lossPct) / 100;
        const sp2 = cp + (cp * profitPct) / 100;
        const choices = buildNumericChoices(
          rng,
          sp2,
          [-100, -50, -30, 30, 50, 80, 100],
          { prefixEn: '₹' }
        );
        return makeQuestion(
          templateId,
          difficulty,
          `Selling an item for ₹${sp1} causes a ${lossPct}% loss. At what price must it be sold to gain ${profitPct}%?`,
          `একটি জিনিস ₹${toBn(sp1)}-এ বিক্রি করলে ${toBn(lossPct)}% ক্ষতি হয়। ${toBn(profitPct)}% লাভ করতে হলে জিনিসটি কত টাকায় বিক্রি করতে হবে?`,
          choices,
          `Short Trick: Required SP = ${sp1} × (100 + ${profitPct}) / (100 − ${lossPct}) = ${sp1} × ${100 + profitPct}/${100 - lossPct} = ₹${sp2}.`,
          `শর্ট ট্রিক: নতুন বিক্রয়মূল্য = ${toBn(sp1)} × (১০০ + ${toBn(profitPct)}) / (১০০ − ${toBn(lossPct)}) = ₹${toBn(sp2)}।`
        );
      }
    }

    /* ================================================================
     * CHAPTER 3: DISCOUNT
     * ================================================================ */
    case 'disc_successive': {
      const pairs: [number, number][] = [
        [10, 20],
        [20, 25],
        [10, 30],
        [20, 15],
        [25, 20],
        [30, 20],
        [10, 10],
        [20, 20],
        [40, 10],
        [25, 12],
        [30, 10],
        [15, 20],
        [40, 25],
      ];
      const [d1, d2] = rng.pick(pairs);
      const eq = d1 + d2 - (d1 * d2) / 100;
      const askPrice = rng.next() < 0.5;
      if (!askPrice) {
        const choices = buildNumericChoices(rng, eq, [-4, -3, -2, 2, 3, 4, 5], {
          suffixEn: '%',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `What single discount is equivalent to two successive discounts of ${d1}% and ${d2}%?`,
          `পরপর ${toBn(d1)}% এবং ${toBn(d2)}% ছাড়ের সমতুল্য একক ছাড় কত শতাংশ?`,
          choices,
          `Short Trick: Equivalent Discount = d1 + d2 − (d1×d2)/100 = ${d1} + ${d2} − ${(d1 * d2) / 100} = ${eq}%.`,
          `শর্ট ট্রিক: সমতুল্য ছাড় = d1 + d2 − (d1×d2)/১০০ = ${toBn(d1)} + ${toBn(d2)} − ${toBn((d1 * d2) / 100)} = ${toBn(eq)}%।`
        );
      } else {
        const mp = rng.pick([400, 500, 800, 1000, 1200, 1500, 2000, 2500, 3000]);
        const sp = Math.round((mp * (100 - d1) * (100 - d2)) / 10000);
        const choices = buildNumericChoices(
          rng,
          sp,
          [-80, -40, -20, 20, 40, 60, 80],
          { prefixEn: '₹' }
        );
        return makeQuestion(
          templateId,
          difficulty,
          `An item marked at ₹${mp} is sold after two successive discounts of ${d1}% and ${d2}%. Find its selling price.`,
          `₹${toBn(mp)} ধার্য মূল্যের একটি পণ্যে পরপর ${toBn(d1)}% ও ${toBn(d2)}% ছাড় দিলে বিক্রয়মূল্য কত হবে?`,
          choices,
          `Short Trick: SP = ${mp} × ${(100 - d1) / 100} × ${(100 - d2) / 100} = ₹${sp}.`,
          `শর্ট ট্রিক: বিক্রয়মূল্য = ${toBn(mp)} × ${toBn((100 - d1) / 100)} × ${toBn((100 - d2) / 100)} = ₹${toBn(sp)}।`
        );
      }
    }

    case 'disc_marked_price': {
      const sub = rng.int(0, 2);
      if (sub === 0) {
        const pairs: [number, number][] = [
          [20, 10],
          [25, 12],
          [30, 10],
          [40, 15],
          [40, 20],
          [50, 20],
          [50, 30],
          [60, 25],
          [25, 8],
          [35, 20],
        ];
        const [markup, disc] = rng.pick(pairs);
        const netProfit = markup - disc - (markup * disc) / 100;
        const choices = buildNumericChoices(rng, netProfit, [-4, -3, -2, 2, 3, 4, 6], {
          suffixEn: '%',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A shopkeeper marks his goods ${markup}% above cost price and allows a ${disc}% discount. What is his profit percentage?`,
          `একজন দোকানদার পণ্যের দাম ক্রয়মূল্যের চেয়ে ${toBn(markup)}% বাড়িয়ে ধার্য করেন এবং ${toBn(disc)}% ছাড় দেন। তাঁর শতকরা লাভ কত?`,
          choices,
          `Short Trick: Profit % = M − D − (M×D)/100 = ${markup} − ${disc} − ${(markup * disc) / 100} = ${netProfit}%.`,
          `শর্ট ট্রিক: লাভ % = M − D − (M×D)/১০০ = ${toBn(markup)} − ${toBn(disc)} − ${toBn((markup * disc) / 100)} = ${toBn(netProfit)}%।`
        );
      } else if (sub === 1) {
        // Find Marked Price from SP and Discount %
        const disc = rng.pick([10, 15, 20, 25, 30]);
        const mp = rng.int(4, 24) * 50;
        const sp = mp - (mp * disc) / 100;
        const choices = buildNumericChoices(
          rng,
          mp,
          [-100, -50, -40, 40, 50, 100, 150],
          { prefixEn: '₹' }
        );
        return makeQuestion(
          templateId,
          difficulty,
          `After allowing a discount of ${disc}%, an article is sold for ₹${sp}. Find its Marked Price.`,
          `একটি পণ্যে ${toBn(disc)}% ছাড় দেওয়ার পর ₹${toBn(sp)}-এ বিক্রি করা হলো। পণ্যটির ধার্য মূল্য কত?`,
          choices,
          `Short Trick: MP = SP × 100 / (100 − ${disc}) = ${sp} × 100 / ${100 - disc} = ₹${mp}.`,
          `শর্ট ট্রিক: ধার্য মূল্য = বিক্রয়মূল্য × ১০০ / (১০০ − ${toBn(disc)}) = ${toBn(sp)} × ১০০ / ${toBn(100 - disc)} = ₹${toBn(mp)}।`
        );
      } else {
        // Buy X get Y free -> effective discount % = Y/(X+Y)*100
        const freePairs: [number, number, number][] = [
          [3, 1, 25],
          [4, 1, 20],
          [7, 3, 30],
          [3, 2, 40],
          [9, 1, 10],
          [17, 3, 15],
          [8, 2, 20],
          [5, 5, 50],
        ];
        const [buy, free, discPct] = rng.pick(freePairs);
        const choices = buildNumericChoices(rng, discPct, [-6, -5, -4, 4, 5, 8, 10], {
          suffixEn: '%',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A store offers "Buy ${buy}, Get ${free} Free". What is the effective discount percentage?`,
          `একটি দোকানে "${toBn(buy)}টি কিনলে ${toBn(free)}টি ফ্রি" অফার চলছে। প্রকৃত ছাড়ের শতকরা হার কত?`,
          choices,
          `Short Trick: Discount % = (Free / Total Items) × 100 = (${free} / ${buy + free}) × 100 = ${discPct}%.`,
          `শর্ট ট্রিক: ছাড় % = (ফ্রি / মোট জিনিস) × ১০০ = (${toBn(free)} / ${toBn(buy + free)}) × ১০০ = ${toBn(discPct)}%।`
        );
      }
    }

    /* ================================================================
     * CHAPTER 4: SIMPLE INTEREST
     * ================================================================ */
    case 'si_interest_or_rate': {
      const p = rng.int(4, difficulty === 'hard' ? 24 : 14) * 250;
      const r = rng.pick([4, 5, 6, 8, 10, 12]);
      const t = rng.int(2, 6);
      const si = (p * r * t) / 100;
      const askRate = rng.next() < 0.5;

      if (!askRate) {
        const choices = buildNumericChoices(
          rng,
          si,
          [-100, -60, -40, 40, 60, 100, 120],
          { prefixEn: '₹' }
        );
        return makeQuestion(
          templateId,
          difficulty,
          `Find the Simple Interest on ₹${p} at ${r}% per annum for ${t} years.`,
          `বার্ষিক ${toBn(r)}% সরল সুদের হারে ₹${toBn(p)} টাকার ${toBn(t)} বছরের সরল সুদ কত হবে?`,
          choices,
          `Short Trick: SI = (P × R × T)/100 = (${p} × ${r} × ${t})/100 = ₹${si}.`,
          `শর্ট ট্রিক: সরল সুদ = (P × R × T)/১০০ = (${toBn(p)} × ${toBn(r)} × ${toBn(t)})/১০০ = ₹${toBn(si)}।`
        );
      } else {
        const choices = buildNumericChoices(rng, r, [-3, -2, -1, 1, 2, 3, 4], {
          suffixEn: '%',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `At what annual rate of Simple Interest will ₹${p} yield an interest of ₹${si} in ${t} years?`,
          `বার্ষিক কত শতাংশ সরল সুদের হারে ₹${toBn(p)} টাকা ${toBn(t)} বছরে ₹${toBn(si)} সুদ দেবে?`,
          choices,
          `Short Trick: Rate = (SI × 100)/(P × T) = (${si} × 100)/(${p} × ${t}) = ${r}%.`,
          `শর্ট ট্রিক: সুদের হার = (SI × ১০০)/(P × T) = (${toBn(si)} × ১০০)/(${toBn(p)} × ${toBn(t)}) = ${toBn(r)}%।`
        );
      }
    }

    case 'si_amount_time': {
      const sub = rng.int(0, 2);
      if (sub === 0) {
        // Find Time in years
        const p = rng.int(4, 18) * 200;
        const r = rng.pick([5, 6, 8, 10, 12]);
        const t = rng.int(2, 7);
        const si = (p * r * t) / 100;
        const choices = buildNumericChoices(rng, t, [-2, -1, 1, 2, 3, 4], {
          suffixEn: ' yrs',
          suffixBn: ' বছর',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `In how many years will ₹${p} earn a Simple Interest of ₹${si} at ${r}% per annum?`,
          `বার্ষিক ${toBn(r)}% সরল সুদে ₹${toBn(p)} টাকা কত বছরে ₹${toBn(si)} সুদ দেবে?`,
          choices,
          `Short Trick: Time = (SI × 100) / (P × R) = (${si} × 100) / (${p} × ${r}) = ${t} years.`,
          `শর্ট ট্রিক: সময় = (SI × ১০০) / (P × R) = (${toBn(si)} × ১০০) / (${toBn(p)} × ${toBn(r)}) = ${toBn(t)} বছর।`
        );
      } else if (sub === 1) {
        // Sum becomes n times in T years -> find Rate % = 100*(n-1)/T
        const pairs: [number, number, number][] = [
          [2, 5, 20],
          [2, 10, 10],
          [2, 20, 5],
          [2, 4, 25],
          [3, 10, 20],
          [3, 20, 10],
          [3, 8, 25],
          [4, 15, 20],
          [4, 20, 15],
          [4, 12, 25],
        ];
        const [times, yrs, rate] = rng.pick(pairs);
        const multEn = times === 2 ? 'double' : times === 3 ? 'triple' : '4 times';
        const multBn = times === 2 ? 'দ্বিগুণ' : times === 3 ? 'তিনগুণ' : 'চারগুণ';
        const choices = buildNumericChoices(rng, rate, [-5, -4, -2, 2, 4, 5, 8], {
          suffixEn: '%',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A sum of money becomes ${multEn} itself in ${yrs} years at Simple Interest. What is the annual rate of interest?`,
          `কোনো আসল সরল সুদে ${toBn(yrs)} বছরে সুদে-আসলে ${multBn} হয়। বার্ষিক সরল সুদের হার কত?`,
          choices,
          `Short Trick: Rate = 100 × (n − 1) / T = 100 × (${times} − 1) / ${yrs} = ${rate}%.`,
          `শর্ট ট্রিক: সুদের হার = ১০০ × (n − ১) / T = ১০০ × (${toBn(times)} − ১) / ${toBn(yrs)} = ${toBn(rate)}%।`
        );
      } else {
        // Total Amount = P + SI
        const p = rng.int(3, 16) * 250;
        const r = rng.pick([4, 6, 8, 10, 12]);
        const t = rng.int(2, 5);
        const si = (p * r * t) / 100;
        const amount = p + si;
        const choices = buildNumericChoices(
          rng,
          amount,
          [-150, -100, -50, 50, 100, 150, 200],
          { prefixEn: '₹' }
        );
        return makeQuestion(
          templateId,
          difficulty,
          `What total amount will ₹${p} become in ${t} years at ${r}% per annum Simple Interest?`,
          `বার্ষিক ${toBn(r)}% সরল সুদে ₹${toBn(p)} টাকা ${toBn(t)} বছরে সুদে-আসলে মোট কত টাকা হবে?`,
          choices,
          `Short Trick: SI = (${p}×${r}×${t})/100 = ₹${si}. Amount = P + SI = ${p} + ${si} = ₹${amount}.`,
          `শর্ট ট্রিক: সুদ = (${toBn(p)}×${toBn(r)}×${toBn(t)})/১০০ = ₹${toBn(si)}। সুদ-আসল = ${toBn(p)} + ${toBn(si)} = ₹${toBn(amount)}।`
        );
      }
    }

    /* ================================================================
     * CHAPTER 5: COMPOUND INTEREST
     * ================================================================ */
    case 'ci_2yr_total': {
      const r = rng.pick([5, 10, 15, 20]);
      const mult =
        r === 5 || r === 15 ? rng.pick([4, 8, 12, 16, 20]) : rng.pick([1, 2, 3, 4, 5, 6, 8, 10]);
      const p = mult * 1000;
      const effPct = 2 * r + (r * r) / 100;
      const ci = Math.round((p * effPct) / 100);
      const askAmount = rng.next() < 0.4;

      if (!askAmount) {
        const choices = buildNumericChoices(
          rng,
          ci,
          [-100, -60, -40, 40, 60, 80, 120],
          { prefixEn: '₹' }
        );
        return makeQuestion(
          templateId,
          difficulty,
          `Find the Compound Interest on ₹${p} for 2 years at ${r}% per annum compounded annually.`,
          `বার্ষিক ${toBn(r)}% চক্রবৃদ্ধি সুদের হারে ₹${toBn(p)} টাকার ২ বছরের চক্রবৃদ্ধি সুদ কত হবে?`,
          choices,
          `Short Trick: 2-Yr Effective CI Rate = 2R + R²/100 = ${effPct}%. CI = ${effPct}% of ${p} = ₹${ci}.`,
          `শর্ট ট্রিক: ২ বছরের কার্যকর সুদের হার = ২R + R²/১০০ = ${toBn(effPct)}%। সুদ = ${toBn(p)}-এর ${toBn(effPct)}% = ₹${toBn(ci)}।`
        );
      } else {
        const amount = p + ci;
        const choices = buildNumericChoices(
          rng,
          amount,
          [-150, -100, -50, 50, 100, 150, 200],
          { prefixEn: '₹' }
        );
        return makeQuestion(
          templateId,
          difficulty,
          `What will ₹${p} amount to in 2 years at ${r}% per annum Compound Interest?`,
          `বার্ষিক ${toBn(r)}% চক্রবৃদ্ধি সুদে ₹${toBn(p)} টাকা ২ বছরে সুদে-আসলে কত হবে?`,
          choices,
          `Short Trick: 2-Yr CI = ${effPct}% of ${p} = ₹${ci}. Total Amount = ${p} + ${ci} = ₹${amount}.`,
          `শর্ট ট্রিক: ২ বছরের চক্রবৃদ্ধি সুদ = ${toBn(p)}-এর ${toBn(effPct)}% = ₹${toBn(ci)}। সুদ-আসল = ${toBn(p)} + ${toBn(ci)} = ₹${toBn(amount)}।`
        );
      }
    }

    case 'ci_si_2yr_diff': {
      const r = rng.pick([4, 5, 8, 10, 12, 15, 20]);
      const p =
        r % 5 === 0
          ? rng.pick([2000, 4000, 5000, 8000, 10000, 12000])
          : rng.pick([2500, 5000, 7500, 10000, 15000]);
      const diff = Math.round((p * r * r) / 10000);
      const sub = rng.int(0, 2);
      if (sub === 0) {
        const choices = buildNumericChoices(
          rng,
          diff,
          [-20, -10, -5, 5, 10, 15, 25],
          { prefixEn: '₹' }
        );
        return makeQuestion(
          templateId,
          difficulty,
          `Find the difference between Compound Interest and Simple Interest on ₹${p} for 2 years at ${r}% per annum.`,
          `বার্ষিক ${toBn(r)}% সুদের হারে ₹${toBn(p)} টাকার ২ বছরের চক্রবৃদ্ধি সুদ ও সরল সুদের পার্থক্য কত?`,
          choices,
          `Short Trick: 2-Year (CI − SI) = P × (R/100)² = ${p} × (${r}/100)² = ₹${diff}.`,
          `শর্ট ট্রিক: ২ বছরের (CI − SI) = P × (R/১০০)² = ${toBn(p)} × (${toBn(r)}/১০০)² = ₹${toBn(diff)}।`
        );
      } else if (sub === 1) {
        const choices = buildNumericChoices(
          rng,
          p,
          [-2000, -1000, -500, 500, 1000, 2000],
          { prefixEn: '₹' }
        );
        return makeQuestion(
          templateId,
          difficulty,
          `If the difference between CI and SI on a sum for 2 years at ${r}% per annum is ₹${diff}, find the principal sum.`,
          `বার্ষিক ${toBn(r)}% হারে কোনো আসলের ২ বছরের চক্রবৃদ্ধি ও সরল সুদের পার্থক্য ₹${toBn(diff)} হলে আসল কত?`,
          choices,
          `Short Trick: Principal = Diff × (100/R)² = ${diff} × (100/${r})² = ₹${p}.`,
          `শর্ট ট্রিক: আসল = পার্থক্য × (১০০/R)² = ${toBn(diff)} × (১০০/${toBn(r)})² = ₹${toBn(p)}।`
        );
      } else {
        // Find rate % from 2-year SI and 2-year CI: R = (2*(CI - SI) / SI) * 100
        const si2 = Math.round((p * r * 2) / 100);
        const ci2 = si2 + diff;
        const choices = buildNumericChoices(rng, r, [-3, -2, -1, 1, 2, 3, 4], {
          suffixEn: '%',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `For a certain sum over 2 years, Simple Interest is ₹${si2} and Compound Interest is ₹${ci2}. Find the annual rate of interest.`,
          `কোনো আসলের ২ বছরের সরল সুদ ₹${toBn(si2)} এবং চক্রবৃদ্ধি সুদ ₹${toBn(ci2)} হলে বার্ষিক সুদের হার কত?`,
          choices,
          `Short Trick: 1-Yr SI = ₹${si2 / 2}. Extra interest in 2nd yr = ₹${diff}. Rate = (${diff}/${si2 / 2}) × 100 = ${r}%.`,
          `শর্ট ট্রিক: ১ বছরের সরল সুদ = ₹${toBn(si2 / 2)}। ২য় বছরে অতিরিক্ত সুদ = ₹${toBn(diff)}। হার = (${toBn(diff)}/${toBn(si2 / 2)}) × ১০০ = ${toBn(r)}%।`
        );
      }
    }

    /* ================================================================
     * CHAPTER 6: RATIO & PROPORTION
     * ================================================================ */
    case 'ratio_divide_amount': {
      const triples: [number, number, number][] = [
        [2, 3, 5],
        [3, 4, 5],
        [2, 5, 7],
        [3, 5, 7],
        [4, 5, 6],
        [1, 3, 4],
        [3, 4, 8],
        [2, 3, 7],
      ];
      const [a, b, c] = rng.pick(triples);
      const sum = a + b + c;
      const unit = rng.int(4, difficulty === 'hard' ? 20 : 12) * 20;
      const total = sum * unit;
      const askDiff = rng.next() < 0.5;
      const ans = askDiff ? (c - a) * unit : c * unit;
      const choices = buildNumericChoices(
        rng,
        ans,
        [-120, -80, -40, 40, 80, 120, 160],
        { prefixEn: '₹' }
      );
      return makeQuestion(
        templateId,
        difficulty,
        askDiff
          ? `₹${total} is divided among A, B, and C in the ratio ${a} : ${b} : ${c}. Find the difference between the largest and smallest shares.`
          : `₹${total} is divided among A, B, and C in the ratio ${a} : ${b} : ${c}. What is C's share?`,
        askDiff
          ? `₹${toBn(total)} টাকা A, B ও C-এর মধ্যে ${toBn(a)} : ${toBn(b)} : ${toBn(c)} অনুপাতে ভাগ করলে সর্বোচ্চ ও সর্বনিম্ন ভাগের পার্থক্য কত?`
          : `₹${toBn(total)} টাকা A, B ও C-এর মধ্যে ${toBn(a)} : ${toBn(b)} : ${toBn(c)} অনুপাতে ভাগ করলে C-এর ভাগ কত?`,
        choices,
        askDiff
          ? `Short Trick: 1 unit = ${total}/(${a}+${b}+${c}) = ₹${unit}. Difference = (${c}−${a}) × ${unit} = ₹${ans}.`
          : `Short Trick: 1 unit = ${total}/${sum} = ₹${unit}. C's share = ${c} × ${unit} = ₹${ans}.`,
        askDiff
          ? `শর্ট ট্রিক: ১ ভাগ = ${toBn(total)}/${toBn(sum)} = ₹${toBn(unit)}। পার্থক্য = (${toBn(c)}−${toBn(a)}) × ${toBn(unit)} = ₹${toBn(ans)}।`
          : `শর্ট ট্রিক: ১ ভাগ = ${toBn(total)}/${toBn(sum)} = ₹${toBn(unit)}। C-এর ভাগ = ${toBn(c)} × ${toBn(unit)} = ₹${toBn(ans)}।`
      );
    }

    case 'ratio_coins': {
      const coinRatios: [number, number, number][] = [
        [2, 4, 4],
        [3, 4, 4],
        [2, 6, 4],
        [1, 2, 4],
        [3, 2, 4],
        [4, 4, 8],
        [2, 4, 8],
        [5, 4, 4],
      ];
      const [r1, r50, r25] = rng.pick(coinRatios);
      const unitValue = r1 + r50 * 0.5 + r25 * 0.25;
      const mult = rng.int(5, difficulty === 'hard' ? 24 : 15);
      const totalRs = unitValue * mult;
      const ask50 = rng.next() < 0.55;
      const ans = (ask50 ? r50 : r25) * mult;
      const choices = buildNumericChoices(rng, ans, [-20, -12, -8, 8, 12, 16, 24]);
      return makeQuestion(
        templateId,
        difficulty,
        `A bag contains ₹1, 50-paisa, and 25-paisa coins in the ratio ${r1} : ${r50} : ${r25}. If the total value is ₹${totalRs}, find the number of ${ask50 ? '50-paisa' : '25-paisa'} coins.`,
        `একটি ব্যাগে ১ টাকা, ৫০ পয়সা ও ২৫ পয়সার মুদ্রার সংখ্যার অনুপাত ${toBn(r1)} : ${toBn(r50)} : ${toBn(r25)}। মোট মূল্য ₹${toBn(totalRs)} হলে ${ask50 ? '৫০ পয়সার' : '২৫ পয়সার'} মুদ্রা কয়টি আছে?`,
        choices,
        `Short Trick: Value per ratio unit = ₹(${r1}×1 + ${r50}×0.5 + ${r25}×0.25) = ₹${unitValue}. Multiplier = ${totalRs}/${unitValue} = ${mult}. Coins = ${ask50 ? r50 : r25} × ${mult} = ${ans}.`,
        `শর্ট ট্রিক: একক মূল্য = ₹(${toBn(r1)}×১ + ${toBn(r50)}×০.৫ + ${toBn(r25)}×০.২৫) = ₹${toBn(unitValue)}। গুণিতক = ${toBn(totalRs)}/${toBn(unitValue)} = ${toBn(mult)}। মুদ্রা সংখ্যা = ${toBn(ask50 ? r50 : r25)} × ${toBn(mult)} = ${toBn(ans)}টি।`
      );
    }

    case 'ratio_income_expense': {
      const pairs: [number, number, number][] = [
        [5, 4, 2],
        [7, 5, 2],
        [4, 3, 1],
        [6, 5, 1],
        [9, 7, 2],
        [5, 4, 1],
        [8, 5, 1],
      ];
      const [iA, iB, diffUnit] = rng.pick(pairs);
      const eA = iA - diffUnit;
      const eB = iB - diffUnit;
      const unitRs = rng.pick([1000, 1500, 2000, 2500, 3000, 4000]);
      const savings = diffUnit * unitRs;
      const incA = iA * unitRs;
      const choices = buildNumericChoices(
        rng,
        incA,
        [-4000, -2000, -1000, 1000, 2000, 3000, 4000],
        { prefixEn: '₹' }
      );
      return makeQuestion(
        templateId,
        difficulty,
        `The monthly incomes of A and B are in the ratio ${iA} : ${iB}, and their expenses are in the ratio ${eA} : ${eB}. If each saves ₹${savings}, find A's monthly income.`,
        `A ও B-এর মাসিক আয়ের অনুপাত ${toBn(iA)} : ${toBn(iB)} এবং ব্যয়ের অনুপাত ${toBn(eA)} : ${toBn(eB)}। প্রত্যেকে ₹${toBn(savings)} সঞ্চয় করলে A-এর মাসিক আয় কত?`,
        choices,
        `Short Trick: Ratio gap is equal (${iA}−${eA} = ${iB}−${eB} = ${diffUnit} unit). So 1 unit = ${savings}/${diffUnit} = ₹${unitRs}. A's income = ${iA} × ${unitRs} = ₹${incA}.`,
        `শর্ট ট্রিক: অনুপাতের পার্থক্য সমান (${toBn(iA)}−${toBn(eA)} = ${toBn(iB)}−${toBn(eB)} = ${toBn(diffUnit)} একক)। তাই ১ একক = ₹${toBn(unitRs)}। A-এর আয় = ${toBn(iA)} × ${toBn(unitRs)} = ₹${toBn(incA)}।`
      );
    }

    case 'ratio_proportion_mean': {
      if (rng.next() < 0.5) {
        // Mean proportional of a and b = sqrt(a*b)
        const sqPairs: [number, number, number][] = [
          [4, 9, 6],
          [4, 16, 8],
          [9, 16, 12],
          [4, 25, 10],
          [9, 25, 15],
          [16, 25, 20],
          [8, 18, 12],
          [6, 24, 12],
          [12, 27, 18],
          [8, 32, 16],
          [9, 36, 18],
        ];
        const [a, b, ans] = rng.pick(sqPairs);
        const choices = buildNumericChoices(rng, ans, [-5, -3, -2, 2, 3, 4, 6]);
        return makeQuestion(
          templateId,
          difficulty,
          `Find the mean proportional between ${a} and ${b}.`,
          `${toBn(a)} এবং ${toBn(b)}-এর মধ্যসমানুপাতী (Mean Proportional) কত?`,
          choices,
          `Short Trick: Mean Proportional = √(a × b) = √(${a} × ${b}) = √${a * b} = ${ans}.`,
          `শর্ট ট্রিক: মধ্যসমানুপাতী = √(a × b) = √(${toBn(a)} × ${toBn(b)}) = √${toBn(a * b)} = ${toBn(ans)}।`
        );
      } else {
        // Third proportional to a and b = b²/a
        const thirdPairs: [number, number, number][] = [
          [4, 6, 9],
          [4, 8, 16],
          [6, 12, 24],
          [8, 12, 18],
          [9, 12, 16],
          [12, 18, 27],
          [5, 10, 20],
          [16, 24, 36],
          [10, 20, 40],
        ];
        const [a, b, ans] = rng.pick(thirdPairs);
        const choices = buildNumericChoices(rng, ans, [-8, -6, -3, 3, 6, 8, 10]);
        return makeQuestion(
          templateId,
          difficulty,
          `What is the third proportional to ${a} and ${b}?`,
          `${toBn(a)} এবং ${toBn(b)}-এর তৃতীয় সমানুপাতী কত?`,
          choices,
          `Short Trick: Third Proportional = b² / a = ${b}² / ${a} = ${b * b}/${a} = ${ans}.`,
          `শর্ট ট্রিক: তৃতীয় সমানুপাতী = b² / a = ${toBn(b)}² / ${toBn(a)} = ${toBn(ans)}।`
        );
      }
    }

    /* ================================================================
     * CHAPTER 7: PARTNERSHIP
     * ================================================================ */
    case 'partnership_profit': {
      const sub = rng.int(0, 2);
      if (sub === 0) {
        // Two partners different capital & time
        const setups: [number, number, number, number][] = [
          [5, 12, 6, 8],
          [4, 12, 6, 6],
          [6, 10, 5, 8],
          [8, 6, 6, 12],
          [5, 8, 10, 6],
          [9, 8, 6, 10],
          [6, 12, 9, 6],
          [4, 9, 6, 8],
          [7, 8, 4, 10],
          [3, 12, 4, 6],
        ];
        const [c1, t1, c2, t2] = rng.pick(setups);
        const p1 = c1 * t1;
        const p2 = c2 * t2;
        const g = gcd(p1, p2);
        const r1 = p1 / g;
        const r2 = p2 / g;
        const unitProfit = rng.pick([300, 400, 500, 600, 800, 1000, 1200]);
        const totalProfit = (r1 + r2) * unitProfit;
        const askA = rng.next() < 0.55;
        const share = (askA ? r1 : r2) * unitProfit;
        const choices = buildNumericChoices(
          rng,
          share,
          [-1000, -600, -400, 400, 600, 800, 1000],
          { prefixEn: '₹' }
        );
        return makeQuestion(
          templateId,
          difficulty,
          `A invests ₹${c1 * 1000} for ${t1} months and B invests ₹${c2 * 1000} for ${t2} months in a business. Out of a total profit of ₹${totalProfit}, find ${askA ? 'A' : 'B'}'s share.`,
          `একটি ব্যবসায় A ₹${toBn(c1 * 1000)} টাকা ${toBn(t1)} মাসের জন্য এবং B ₹${toBn(c2 * 1000)} টাকা ${toBn(t2)} মাসের জন্য বিনিয়োগ করে। মোট লাভ ₹${toBn(totalProfit)} হলে ${askA ? 'A' : 'B'}-এর লভ্যাংশ কত?`,
          choices,
          `Short Trick: Profit Ratio = (Capital × Time) = (${c1}×${t1}) : (${c2}×${t2}) = ${r1}:${r2}. ${askA ? 'A' : 'B'}'s share = (${askA ? r1 : r2}/${r1 + r2}) × ${totalProfit} = ₹${share}.`,
          `শর্ট ট্রিক: লাভের অনুপাত = (মূলধন × সময়) = (${toBn(c1)}×${toBn(t1)}) : (${toBn(c2)}×${toBn(t2)}) = ${toBn(r1)}:${toBn(r2)}। ${askA ? 'A' : 'B'}-এর ভাগ = (${toBn(askA ? r1 : r2)}/${toBn(r1 + r2)}) × ${toBn(totalProfit)} = ₹${toBn(share)}।`
        );
      } else if (sub === 1) {
        // 3 partners equal time (1 year)
        const triples: [number, number, number][] = [
          [2, 3, 5],
          [3, 4, 5],
          [4, 5, 6],
          [3, 5, 7],
          [2, 5, 8],
          [5, 6, 9],
        ];
        const [a, b, c] = rng.pick(triples);
        const capMult = rng.pick([2000, 3000, 5000, 10000]);
        const unitProfit = rng.pick([400, 500, 600, 800, 1000]);
        const totalProfit = (a + b + c) * unitProfit;
        const askB = rng.next() < 0.5;
        const ans = (askB ? b : c) * unitProfit;
        const choices = buildNumericChoices(
          rng,
          ans,
          [-1000, -600, -400, 400, 600, 800, 1200],
          { prefixEn: '₹' }
        );
        return makeQuestion(
          templateId,
          difficulty,
          `A, B, and C invest ₹${a * capMult}, ₹${b * capMult}, and ₹${c * capMult} respectively for 1 year. Out of an annual profit of ₹${totalProfit}, find ${askB ? 'B' : 'C'}'s share.`,
          `A, B ও C যথাক্রমে ₹${toBn(a * capMult)}, ₹${toBn(b * capMult)} এবং ₹${toBn(c * capMult)} টাকা ১ বছরের জন্য বিনিয়োগ করে। বার্ষিক মোট লাভ ₹${toBn(totalProfit)} হলে ${askB ? 'B' : 'C'}-এর লভ্যাংশ কত?`,
          choices,
          `Short Trick: Equal time ⇒ Profit Ratio = Investment Ratio = ${a}:${b}:${c} (Sum = ${a + b + c}). ${askB ? 'B' : 'C'}'s share = (${askB ? b : c}/${a + b + c}) × ${totalProfit} = ₹${ans}.`,
          `শর্ট ট্রিক: সময় সমান ⇒ লাভের অনুপাত = মূলধনের অনুপাত = ${toBn(a)}:${toBn(b)}:${toBn(c)}। ${askB ? 'B' : 'C'}-এর ভাগ = (${toBn(askB ? b : c)}/${toBn(a + b + c)}) × ${toBn(totalProfit)} = ₹${toBn(ans)}।`
        );
      } else {
        // B joins after m months
        const joinPairs: [number, number, number][] = [
          [4, 6, 4], // A: 4*12=48, B: 6*8=48 -> skip
          [5, 6, 4], // A: 60, B: 48 => 5:4
          [4, 8, 6], // A: 48, B: 48 -> skip
          [6, 8, 3], // A: 72, B: 72 -> skip
          [5, 8, 6], // A: 60, B: 48 => 5:4
          [6, 9, 4], // A: 72, B: 72 -> skip
          [3, 6, 4], // A: 36, B: 48 => 3:4
          [4, 9, 4], // A: 48, B: 72 => 2:3
          [8, 9, 4], // A: 96, B: 72 => 4:3
          [6, 10, 6], // A: 72, B: 60 => 6:5
          [5, 10, 8], // A: 60, B: 40 => 3:2
        ];
        const valid = joinPairs.filter(([c1, c2, m]) => c1 * 12 !== c2 * (12 - m));
        const [c1, c2, afterM] = rng.pick(valid);
        const bMonths = 12 - afterM;
        const p1 = c1 * 12;
        const p2 = c2 * bMonths;
        const g = gcd(p1, p2);
        const r1 = p1 / g;
        const r2 = p2 / g;
        const unit = rng.pick([400, 500, 600, 800, 1000]);
        const totalProfit = (r1 + r2) * unit;
        const shareB = r2 * unit;
        const choices = buildNumericChoices(
          rng,
          shareB,
          [-1000, -600, -400, 400, 600, 800, 1000],
          { prefixEn: '₹' }
        );
        return makeQuestion(
          templateId,
          difficulty,
          `A starts a business with ₹${c1 * 1000}. After ${afterM} months, B joins with ₹${c2 * 1000}. At the end of the year, out of a profit of ₹${totalProfit}, what is B's share?`,
          `A ₹${toBn(c1 * 1000)} টাকা দিয়ে ব্যবসা শুরু করে। ${toBn(afterM)} মাস পর B ₹${toBn(c2 * 1000)} টাকা নিয়ে যোগ দেয়। বছর শেষে মোট ₹${toBn(totalProfit)} লাভ হলে B-এর ভাগ কত?`,
          choices,
          `Short Trick: A works 12m, B works ${bMonths}m. Ratio = (${c1}×12):(${c2}×${bMonths}) = ${r1}:${r2}. B's share = (${r2}/${r1 + r2}) × ${totalProfit} = ₹${shareB}.`,
          `শর্ট ট্রিক: A-এর সময় ১২ মাস, B-এর ${toBn(bMonths)} মাস। অনুপাত = ${toBn(r1)}:${toBn(r2)}। B-এর ভাগ = (${toBn(r2)}/${toBn(r1 + r2)}) × ${toBn(totalProfit)} = ₹${toBn(shareB)}।`
        );
      }
    }

    /* ================================================================
     * CHAPTER 8: AVERAGE
     * ================================================================ */
    case 'avg_age_replacement': {
      const replaceMode = rng.next() < 0.55;
      if (replaceMode) {
        const n = rng.pick([6, 8, 10, 12, 15, 18]);
        const inc = rng.pick([1, 2, 3]);
        const oldAge = rng.int(18, 36);
        const newAge = oldAge + n * inc;
        const choices = buildNumericChoices(rng, newAge, [-6, -4, -2, 2, 4, 6, 8], {
          suffixEn: ' yrs',
          suffixBn: ' বছর',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `The average age of ${n} people increases by ${inc} year${inc > 1 ? 's' : ''} when a person aged ${oldAge} years is replaced by a newcomer. What is the newcomer's age?`,
          `${toBn(n)} জন লোকের গড় বয়স ${toBn(inc)} বছর বৃদ্ধি পায় যখন ${toBn(oldAge)} বছর বয়সী একজনের বদলে একজন নতুন লোক আসে। নতুন লোকটির বয়স কত?`,
          choices,
          `Short Trick: New Age = Replaced Age + (N × Increase) = ${oldAge} + (${n} × ${inc}) = ${newAge} years.`,
          `শর্ট ট্রিক: নতুন বয়স = পুরনো বয়স + (সংখ্যা × বৃদ্ধি) = ${toBn(oldAge)} + (${toBn(n)} × ${toBn(inc)}) = ${toBn(newAge)} বছর।`
        );
      } else {
        const students = rng.pick([14, 19, 24, 29, 34, 39]);
        const avg = rng.int(12, 19);
        const inc = rng.pick([1, 2]);
        const teacherAge = avg + (students + 1) * inc;
        const choices = buildNumericChoices(rng, teacherAge, [-6, -4, -2, 2, 4, 6, 8], {
          suffixEn: ' yrs',
          suffixBn: ' বছর',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `The average age of ${students} students is ${avg} years. When the teacher's age is included, the average increases by ${inc} year${inc > 1 ? 's' : ''}. Find the teacher's age.`,
          `${toBn(students)} জন ছাত্রের গড় বয়স ${toBn(avg)} বছর। শিক্ষকের বয়স যুক্ত করলে গড় বয়স ${toBn(inc)} বছর বৃদ্ধি পায়। শিক্ষকের বয়স কত?`,
          choices,
          `Short Trick: Teacher's Age = Old Avg + (New Total × Increase) = ${avg} + (${students + 1} × ${inc}) = ${teacherAge} years.`,
          `শর্ট ট্রিক: শিক্ষকের বয়স = পুরনো গড় + (মোট সংখ্যা × বৃদ্ধি) = ${toBn(avg)} + (${toBn(students + 1)} × ${toBn(inc)}) = ${toBn(teacherAge)} বছর।`
        );
      }
    }

    case 'avg_cricket_runs': {
      const innings = rng.pick([8, 9, 10, 11, 14, 15, 19]);
      const oldAvg = rng.int(26, 52);
      const inc = rng.pick([2, 3, 4]);
      const score = oldAvg + (innings + 1) * inc;
      const newAvg = oldAvg + inc;
      const askRuns = rng.next() < 0.55;

      if (askRuns) {
        const choices = buildNumericChoices(rng, score, [-12, -8, -4, 4, 8, 12, 16], {
          suffixEn: ' runs',
          suffixBn: ' রান',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A batsman has an average of ${oldAvg} runs in ${innings} innings. How many runs must he score in his ${innings + 1}th inning to increase his average by ${inc} runs?`,
          `একজন ব্যাটসম্যানের ${toBn(innings)}টি ইনিংসে গড় রান ${toBn(oldAvg)}। গড় রান ${toBn(inc)} বাড়াতে হলে ${toBn(innings + 1)}তম ইনিংসে তাঁকে কত রান করতে হবে?`,
          choices,
          `Short Trick: Required Runs = Old Avg + (New Innings × Increase) = ${oldAvg} + (${innings + 1} × ${inc}) = ${score} runs.`,
          `শর্ট ট্রিক: প্রয়োজনীয় রান = পুরনো গড় + (নতুন ইনিংস × বৃদ্ধি) = ${toBn(oldAvg)} + (${toBn(innings + 1)} × ${toBn(inc)}) = ${toBn(score)} রান।`
        );
      } else {
        const choices = buildNumericChoices(rng, newAvg, [-5, -3, -2, 2, 3, 5, 6], {
          suffixEn: ' runs',
          suffixBn: ' রান',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A cricketer scored ${score} runs in his ${innings + 1}th inning, which raised his batting average by ${inc} runs. What is his new average?`,
          `একজন ক্রিকেটার তাঁর ${toBn(innings + 1)}তম ইনিংসে ${toBn(score)} রান করায় তাঁর গড় রান ${toBn(inc)} বৃদ্ধি পেল। তাঁর বর্তমান গড় রান কত?`,
          choices,
          `Short Trick: New Avg = Score − (Previous Innings × Increase) = ${score} − (${innings} × ${inc}) = ${newAvg} runs.`,
          `শর্ট ট্রিক: বর্তমান গড় = রান − (আগের ইনিংস × বৃদ্ধি) = ${toBn(score)} − (${toBn(innings)} × ${toBn(inc)}) = ${toBn(newAvg)} রান।`
        );
      }
    }

    case 'avg_consecutive': {
      const count = rng.pick([5, 7, 9]);
      const mode = rng.pick(['all', 'even', 'odd'] as const);
      const step = mode === 'all' ? 1 : 2;
      let mid = rng.int(16, difficulty === 'hard' ? 72 : 44);
      if (mode === 'even' && mid % 2 !== 0) mid += 1;
      if (mode === 'odd' && mid % 2 === 0) mid += 1;
      const askLargest = rng.next() < 0.6;
      const halfSpan = ((count - 1) / 2) * step;
      const ans = askLargest ? mid + halfSpan : mid - halfSpan;
      const typeEn = mode === 'all' ? 'consecutive integers' : `consecutive ${mode} numbers`;
      const typeBn =
        mode === 'all'
          ? 'ক্রমিক পূর্ণসংখ্যার'
          : mode === 'even'
            ? 'ক্রমিক জোড় সংখ্যার'
            : 'ক্রমিক বিজোড় সংখ্যার';
      const choices = buildNumericChoices(rng, ans, [-6, -4, -2, 2, 4, 6, 8]);
      return makeQuestion(
        templateId,
        difficulty,
        `The average of ${count} ${typeEn} is ${mid}. Find the ${askLargest ? 'largest' : 'smallest'} number.`,
        `${toBn(count)}টি ${typeBn} গড় ${toBn(mid)} হলে ${askLargest ? 'বৃহত্তম' : 'ক্ষুদ্রতম'} সংখ্যাটি কত?`,
        choices,
        `Short Trick: Average of odd count consecutive numbers = Middle term (${mid}). ${askLargest ? 'Largest' : 'Smallest'} = ${mid} ${askLargest ? '+' : '−'} ${halfSpan} = ${ans}.`,
        `শর্ট ট্রিক: বিজোড় সংখ্যক ক্রমিক সংখ্যার গড় = মাঝের সংখ্যা (${toBn(mid)})। ${askLargest ? 'বৃহত্তম' : 'ক্ষুদ্রতম'} = ${toBn(mid)} ${askLargest ? '+' : '−'} ${toBn(halfSpan)} = ${toBn(ans)}।`
      );
    }

    /* ================================================================
     * CHAPTER 9: TIME & WORK
     * ================================================================ */
    case 'tw_ab_together': {
      const pairs: [number, number, number][] = [
        [10, 15, 6],
        [12, 24, 8],
        [15, 30, 10],
        [20, 30, 12],
        [12, 36, 9],
        [18, 36, 12],
        [24, 40, 15],
        [30, 60, 20],
        [6, 12, 4],
        [21, 28, 12],
        [20, 60, 15],
        [14, 42, 10.5], // skip non-int
      ].filter(([, , b]) => Number.isInteger(b)) as [number, number, number][];
      const [a, b, both] = rng.pick(pairs);
      const findB = rng.next() < 0.45;
      if (!findB) {
        const choices = buildNumericChoices(rng, both, [-3, -2, -1, 1, 2, 3, 4], {
          suffixEn: ' days',
          suffixBn: ' দিন',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A can finish a work in ${a} days and B can finish the same work in ${b} days. In how many days can they complete it working together?`,
          `A একটি কাজ ${toBn(a)} দিনে এবং B ওই কাজ ${toBn(b)} দিনে করতে পারে। তারা একসাথে কাজটি কত দিনে শেষ করবে?`,
          choices,
          `Short Trick: Together = (A × B)/(A + B) = (${a} × ${b})/(${a} + ${b}) = ${both} days.`,
          `শর্ট ট্রিক: একসাথে সময় = (A × B)/(A + B) = (${toBn(a)} × ${toBn(b)})/(${toBn(a)} + ${toBn(b)}) = ${toBn(both)} দিন।`
        );
      } else {
        const choices = buildNumericChoices(rng, b, [-8, -6, -4, 4, 6, 8, 10], {
          suffixEn: ' days',
          suffixBn: ' দিন',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A and B together can complete a work in ${both} days, while A alone can finish it in ${a} days. In how many days can B alone finish the work?`,
          `A ও B একসাথে একটি কাজ ${toBn(both)} দিনে করতে পারে এবং A একা কাজটি ${toBn(a)} দিনে করতে পারে। B একা কাজটি কত দিনে করবে?`,
          choices,
          `Short Trick: B alone = (A × Both)/(A − Both) = (${a} × ${both})/(${a} − ${both}) = ${b} days.`,
          `শর্ট ট্রিক: B একা = (A × একসাথে)/(A − একসাথে) = (${toBn(a)} × ${toBn(both)})/(${toBn(a)} − ${toBn(both)}) = ${toBn(b)} দিন।`
        );
      }
    }

    case 'tw_efficiency_ratio': {
      const k = rng.pick([2, 3, 4]);
      const base = rng.int(2, 7);
      const togetherDays = k * base;
      const totalWork = (k + 1) * togetherDays;
      const aAlone = totalWork / k;
      const bAlone = totalWork;
      const askA = rng.next() < 0.65;
      const ans = askA ? aAlone : bAlone;
      const choices = buildNumericChoices(rng, ans, [-10, -6, -4, 4, 6, 8, 12], {
        suffixEn: ' days',
        suffixBn: ' দিন',
      });
      const multEn = k === 2 ? 'twice' : k === 3 ? 'thrice' : '4 times';
      const multBn = k === 2 ? 'দ্বিগুণ' : k === 3 ? 'তিনগুণ' : 'চারগুণ';
      return makeQuestion(
        templateId,
        difficulty,
        `A is ${multEn} as efficient as B. Working together they finish a job in ${togetherDays} days. In how many days can ${askA ? 'A' : 'B'} alone finish it?`,
        `A-এর কর্মদক্ষতা B-এর ${multBn}। তারা একসাথে একটি কাজ ${toBn(togetherDays)} দিনে শেষ করে। ${askA ? 'A' : 'B'} একা কাজটি কত দিনে শেষ করবে?`,
        choices,
        `Short Trick: Efficiency A:B = ${k}:1 (Sum = ${k + 1}). Total work = ${k + 1} × ${togetherDays} = ${totalWork}. ${askA ? 'A' : 'B'} alone = ${totalWork}/${askA ? k : 1} = ${ans} days.`,
        `শর্ট ট্রিক: কর্মদক্ষতা A:B = ${toBn(k)}:১ (মোট = ${toBn(k + 1)})। মোট কাজ = ${toBn(k + 1)} × ${toBn(togetherDays)} = ${toBn(totalWork)}। ${askA ? 'A' : 'B'} একা = ${toBn(totalWork)}/${toBn(askA ? k : 1)} = ${toBn(ans)} দিন।`
      );
    }

    case 'tw_mdh_men_days': {
      // M1 * D1 = M2 * D2
      const setups: [number, number, number, number][] = [
        [12, 15, 18, 10],
        [15, 16, 20, 12],
        [16, 15, 24, 10],
        [18, 20, 24, 15],
        [20, 18, 30, 12],
        [24, 15, 36, 10],
        [10, 24, 15, 16],
        [14, 18, 21, 12],
        [25, 16, 20, 20],
        [30, 14, 21, 20],
        [8, 18, 12, 12],
      ];
      const [m1, d1, m2, d2] = rng.pick(setups);
      const choices = buildNumericChoices(rng, d2, [-5, -4, -2, 2, 4, 5, 6], {
        suffixEn: ' days',
        suffixBn: ' দিন',
      });
      return makeQuestion(
        templateId,
        difficulty,
        `If ${m1} men can complete a work in ${d1} days, in how many days can ${m2} men complete the same work?`,
        `${toBn(m1)} জন লোক একটি কাজ ${toBn(d1)} দিনে করতে পারে। ওই একই কাজ ${toBn(m2)} জন লোক কত দিনে করতে পারবে?`,
        choices,
        `Short Trick (MDH Rule): M1 × D1 = M2 × D2 ⇒ D2 = (${m1} × ${d1}) / ${m2} = ${d2} days.`,
        `শর্ট ট্রিক (MDH সূত্র): M1 × D1 = M2 × D2 ⇒ দিন = (${toBn(m1)} × ${toBn(d1)}) / ${toBn(m2)} = ${toBn(d2)} দিন।`
      );
    }

    /* ================================================================
     * CHAPTER 10: PIPES & CISTERNS
     * ================================================================ */
    case 'tw_pipes_cisterns': {
      const sub = rng.int(0, 2);
      if (sub === 0) {
        // Fill + Empty
        const pairs: [number, number, number][] = [
          [6, 12, 12],
          [8, 12, 24],
          [10, 15, 30],
          [12, 18, 36],
          [12, 20, 30],
          [15, 20, 60],
          [10, 20, 20],
          [6, 10, 15],
          [4, 6, 12],
          [8, 16, 16],
        ];
        const [fillH, emptyH, netH] = rng.pick(pairs);
        const choices = buildNumericChoices(rng, netH, [-8, -6, -4, 4, 6, 8, 10], {
          suffixEn: ' hrs',
          suffixBn: ' ঘণ্টা',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `Pipe A can fill a tank in ${fillH} hours, while Pipe B can empty it in ${emptyH} hours. If both pipes are opened together, in how many hours will the empty tank be filled?`,
          `নল A একটি চৌবাচ্চা ${toBn(fillH)} ঘণ্টায় পূর্ণ করতে পারে এবং নল B সেটি ${toBn(emptyH)} ঘণ্টায় খালি করতে পারে। দুটি নল একসাথে খোলা থাকলে চৌবাচ্চাটি কত ঘণ্টায় পূর্ণ হবে?`,
          choices,
          `Short Trick: Net Fill Time = (A × B)/(B − A) = (${fillH} × ${emptyH})/(${emptyH} − ${fillH}) = ${netH} hours.`,
          `শর্ট ট্রিক: মোট সময় = (A × B)/(B − A) = (${toBn(fillH)} × ${toBn(emptyH)})/(${toBn(emptyH)} − ${toBn(fillH)}) = ${toBn(netH)} ঘণ্টা।`
        );
      } else if (sub === 1) {
        // Two inlet pipes together
        const pairs: [number, number, number][] = [
          [6, 12, 4],
          [10, 15, 6],
          [12, 24, 8],
          [15, 30, 10],
          [20, 30, 12],
          [12, 36, 9],
          [18, 36, 12],
          [24, 40, 15],
          [30, 60, 20],
        ];
        const [a, b, both] = rng.pick(pairs);
        const choices = buildNumericChoices(rng, both, [-3, -2, -1, 1, 2, 3, 4], {
          suffixEn: ' hrs',
          suffixBn: ' ঘণ্টা',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `Two inlet pipes A and B can fill a cistern separately in ${a} hours and ${b} hours. If both are opened together, how long will they take to fill it?`,
          `দুটি নল A ও B আলাদাভাবে একটি চৌবাচ্চা যথাক্রমে ${toBn(a)} ঘণ্টা ও ${toBn(b)} ঘণ্টায় পূর্ণ করে। একসাথে খুলে দিলে কত ঘণ্টায় পূর্ণ হবে?`,
          choices,
          `Short Trick: Together = (A × B)/(A + B) = (${a} × ${b})/(${a} + ${b}) = ${both} hours.`,
          `শর্ট ট্রিক: একসাথে সময় = (A × B)/(A + B) = (${toBn(a)} × ${toBn(b)})/(${toBn(a)} + ${toBn(b)}) = ${toBn(both)} ঘণ্টা।`
        );
      } else {
        // Leak problem: fills in a hrs normally, takes b hrs due to leak -> leak empties full tank in ab/(b-a)
        const pairs: [number, number, number][] = [
          [6, 8, 24],
          [8, 10, 40],
          [10, 12, 60],
          [4, 6, 12],
          [6, 9, 18],
          [12, 15, 60],
          [8, 12, 24],
          [12, 16, 48],
        ];
        const [normalH, leakH, emptyH] = rng.pick(pairs);
        const choices = buildNumericChoices(rng, emptyH, [-10, -6, -4, 4, 6, 8, 12], {
          suffixEn: ' hrs',
          suffixBn: ' ঘণ্টা',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A pipe normally fills a tank in ${normalH} hours. Due to a leak at the bottom, it takes ${leakH} hours to fill. In how many hours can the leak alone empty the full tank?`,
          `একটি নল সাধারণত ${toBn(normalH)} ঘণ্টায় একটি ট্যাঙ্ক পূর্ণ করে। তলদেশে ছিদ্র থাকায় ট্যাঙ্কটি পূর্ণ হতে ${toBn(leakH)} ঘণ্টা সময় লাগে। ছিদ্রটি একা পূর্ণ ট্যাঙ্ক কত ঘণ্টায় খালি করবে?`,
          choices,
          `Short Trick: Leak Empty Time = (T1 × T2)/(T2 − T1) = (${normalH} × ${leakH})/(${leakH} − ${normalH}) = ${emptyH} hours.`,
          `শর্ট ট্রিক: ছিদ্র দিয়ে খালি হওয়ার সময় = (T1 × T2)/(T2 − T1) = (${toBn(normalH)} × ${toBn(leakH)})/(${toBn(leakH)} − ${toBn(normalH)}) = ${toBn(emptyH)} ঘণ্টা।`
        );
      }
    }

    /* ================================================================
     * CHAPTER 11: TIME, SPEED & DISTANCE
     * ================================================================ */
    case 'std_speed_dist_time': {
      const sub = rng.int(0, 2);
      if (sub === 0) {
        // km/h <-> m/s conversion
        const vKmh = rng.pick([18, 36, 54, 72, 90, 108, 126, 144]);
        const vMs = (vKmh * 5) / 18;
        const toMs = rng.next() < 0.55;
        if (toMs) {
          const choices = buildNumericChoices(rng, vMs, [-6, -5, -3, 3, 5, 6, 10], {
            suffixEn: ' m/s',
            suffixBn: ' মি/সে',
          });
          return makeQuestion(
            templateId,
            difficulty,
            `Convert a speed of ${vKmh} km/h into metres per second (m/s).`,
            `${toBn(vKmh)} কিমি/ঘণ্টা গতিবেগকে মিটার/সেকেন্ডে (m/s) প্রকাশ করুন।`,
            choices,
            `Short Trick: Multiply km/h by 5/18. ${vKmh} × 5/18 = ${vMs} m/s.`,
            `শর্ট ট্রিক: কিমি/ঘণ্টাকে ৫/১৮ দিয়ে গুণ করুন। ${toBn(vKmh)} × ৫/১৮ = ${toBn(vMs)} মি/সে।`
          );
        } else {
          const choices = buildNumericChoices(rng, vKmh, [-18, -12, -9, 9, 12, 18], {
            suffixEn: ' km/h',
            suffixBn: ' কিমি/ঘণ্টা',
          });
          return makeQuestion(
            templateId,
            difficulty,
            `Convert a speed of ${vMs} m/s into kilometres per hour (km/h).`,
            `${toBn(vMs)} মিটার/সেকেন্ড গতিবেগকে কিমি/ঘণ্টায় প্রকাশ করুন।`,
            choices,
            `Short Trick: Multiply m/s by 18/5. ${vMs} × 18/5 = ${vKmh} km/h.`,
            `শর্ট ট্রিক: মি/সে-কে ১৮/৫ দিয়ে গুণ করুন। ${toBn(vMs)} × ১৮/৫ = ${toBn(vKmh)} কিমি/ঘণ্টা।`
          );
        }
      } else if (sub === 1) {
        // Average speed for equal distances: 2xy/(x+y)
        const avgPairs: [number, number, number][] = [
          [20, 30, 24],
          [30, 60, 40],
          [40, 60, 48],
          [24, 40, 30],
          [12, 24, 16],
          [15, 30, 20],
          [20, 60, 30],
          [36, 45, 40],
          [45, 90, 60],
        ];
        const [x, y, avg] = rng.pick(avgPairs);
        const choices = buildNumericChoices(rng, avg, [-8, -6, -4, 4, 6, 8, 10], {
          suffixEn: ' km/h',
          suffixBn: ' কিমি/ঘণ্টা',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A car goes from City A to City B at ${x} km/h and returns along the same route at ${y} km/h. Find the average speed for the whole journey.`,
          `একটি গাড়ি A শহর থেকে B শহরে ${toBn(x)} কিমি/ঘণ্টা বেগে গিয়ে ${toBn(y)} কিমি/ঘণ্টা বেগে ফিরে আসে। সমগ্র যাত্রায় গাড়িটির গড় গতিবেগ কত?`,
          choices,
          `Short Trick: Average Speed = 2xy / (x + y) = (2 × ${x} × ${y}) / (${x} + ${y}) = ${avg} km/h.`,
          `শর্ট ট্রিক: গড় গতিবেগ = ২xy / (x + y) = (২ × ${toBn(x)} × ${toBn(y)}) / (${toBn(x)} + ${toBn(y)}) = ${toBn(avg)} কিমি/ঘণ্টা।`
        );
      } else {
        // Basic Distance / Time / Speed calculation
        const speed = rng.pick([36, 45, 54, 60, 72, 80, 90]);
        const hrs = rng.int(2, 7);
        const dist = speed * hrs;
        const choices = buildNumericChoices(rng, dist, [-60, -40, -20, 20, 40, 60, 80], {
          suffixEn: ' km',
          suffixBn: ' কিমি',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A bus travels at a uniform speed of ${speed} km/h. What distance will it cover in ${hrs} hours?`,
          `একটি বাস ঘণ্টায় ${toBn(speed)} কিমি সমবেগে চলে। ${toBn(hrs)} ঘণ্টায় বাসটি কত দূরত্ব অতিক্রম করবে?`,
          choices,
          `Short Trick: Distance = Speed × Time = ${speed} × ${hrs} = ${dist} km.`,
          `শর্ট ট্রিক: দূরত্ব = গতিবেগ × সময় = ${toBn(speed)} × ${toBn(hrs)} = ${toBn(dist)} কিমি।`
        );
      }
    }

    case 'std_relative_meeting': {
      const opp = rng.next() < 0.65;
      if (opp) {
        const v1 = rng.pick([30, 35, 40, 45, 50, 55, 60]);
        const v2 = rng.pick([25, 30, 35, 40, 45, 50]);
        const rel = v1 + v2;
        const hrs = rng.int(2, 6);
        const dist = rel * hrs;
        const choices = buildNumericChoices(rng, hrs, [-2, -1, 1, 2, 3, 4], {
          suffixEn: ' hrs',
          suffixBn: ' ঘণ্টা',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `Two cars ${dist} km apart start moving towards each other at ${v1} km/h and ${v2} km/h. After how many hours will they meet?`,
          `${toBn(dist)} কিমি দূরত্ব থেকে দুটি গাড়ি পরস্পরের দিকে যথাক্রমে ${toBn(v1)} কিমি/ঘণ্টা ও ${toBn(v2)} কিমি/ঘণ্টা বেগে যাত্রা শুরু করলে কত ঘণ্টা পর তারা মিলিত হবে?`,
          choices,
          `Short Trick: Opposite direction ⇒ Relative Speed = ${v1} + ${v2} = ${rel} km/h. Time = ${dist}/${rel} = ${hrs} hours.`,
          `শর্ট ট্রিক: বিপরীত দিক ⇒ আপেক্ষিক বেগ = ${toBn(v1)} + ${toBn(v2)} = ${toBn(rel)} কিমি/ঘণ্টা। সময় = ${toBn(dist)}/${toBn(rel)} = ${toBn(hrs)} ঘণ্টা।`
        );
      } else {
        // Same direction chase
        const vSlow = rng.pick([30, 35, 40, 45, 50]);
        const diff = rng.pick([10, 15, 20, 25]);
        const vFast = vSlow + diff;
        const hrs = rng.int(2, 6);
        const gap = diff * hrs;
        const choices = buildNumericChoices(rng, hrs, [-2, -1, 1, 2, 3, 4], {
          suffixEn: ' hrs',
          suffixBn: ' ঘণ্টা',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A thief is ${gap} km ahead of a policeman. If the thief runs at ${vSlow} km/h and the policeman chases at ${vFast} km/h in the same direction, in how many hours will the policeman catch the thief?`,
          `একজন চোর পুলিশের চেয়ে ${toBn(gap)} কিমি এগিয়ে আছে। চোর ${toBn(vSlow)} কিমি/ঘণ্টা এবং পুলিশ ${toBn(vFast)} কিমি/ঘণ্টা বেগে একই দিকে দৌড়ালে পুলিশ কত ঘণ্টায় চোরকে ধরবে?`,
          choices,
          `Short Trick: Same direction ⇒ Relative Speed = ${vFast} − ${vSlow} = ${diff} km/h. Time = ${gap}/${diff} = ${hrs} hours.`,
          `শর্ট ট্রিক: একই দিক ⇒ আপেক্ষিক বেগ = ${toBn(vFast)} − ${toBn(vSlow)} = ${toBn(diff)} কিমি/ঘণ্টা। সময় = ${toBn(gap)}/${toBn(diff)} = ${toBn(hrs)} ঘণ্টা।`
        );
      }
    }

    /* ================================================================
     * CHAPTER 12: TRAINS & BOATS
     * ================================================================ */
    case 'std_train_pole': {
      const vKmh = rng.pick([36, 54, 72, 90, 108, 126]);
      const vMs = (vKmh * 5) / 18;
      const timeSec = rng.int(6, 20);
      const length = vMs * timeSec;
      const askLength = rng.next() < 0.45;

      if (!askLength) {
        const choices = buildNumericChoices(rng, timeSec, [-4, -3, -2, 2, 3, 4, 5], {
          suffixEn: ' sec',
          suffixBn: ' সেকেন্ড',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A ${length} m long train is running at ${vKmh} km/h. How much time will it take to cross a standing electric pole?`,
          `${toBn(length)} মিটার লম্বা একটি ট্রেন ${toBn(vKmh)} কিমি/ঘণ্টা বেগে চলছে। একটি বৈদ্যুতিক খুঁটি অতিক্রম করতে ট্রেনটির কত সময় লাগবে?`,
          choices,
          `Short Trick: Speed = ${vKmh} × 5/18 = ${vMs} m/s. Time = Length/Speed = ${length}/${vMs} = ${timeSec} sec.`,
          `শর্ট ট্রিক: বেগ = ${toBn(vKmh)} × ৫/১৮ = ${toBn(vMs)} মি/সে। সময় = দৈর্ঘ্য/বেগ = ${toBn(length)}/${toBn(vMs)} = ${toBn(timeSec)} সেকেন্ড।`
        );
      } else {
        const choices = buildNumericChoices(rng, length, [-40, -30, -20, 20, 30, 40, 50], {
          suffixEn: ' m',
          suffixBn: ' মিটার',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A train running at ${vKmh} km/h crosses an electric pole in ${timeSec} seconds. Find the length of the train.`,
          `ঘণ্টায় ${toBn(vKmh)} কিমি বেগে চলা একটি ট্রেন ${toBn(timeSec)} সেকেন্ডে একটি বৈদ্যুতিক খুঁটি অতিক্রম করে। ট্রেনটির দৈর্ঘ্য কত?`,
          choices,
          `Short Trick: Speed = ${vKmh} × 5/18 = ${vMs} m/s. Train Length = Speed × Time = ${vMs} × ${timeSec} = ${length} m.`,
          `শর্ট ট্রিক: বেগ = ${toBn(vKmh)} × ৫/১৮ = ${toBn(vMs)} মি/সে। ট্রেনের দৈর্ঘ্য = বেগ × সময় = ${toBn(vMs)} × ${toBn(timeSec)} = ${toBn(length)} মিটার।`
        );
      }
    }

    case 'std_train_platform': {
      const vKmh = rng.pick([36, 54, 72, 90, 108]);
      const vMs = (vKmh * 5) / 18;
      const totalSec = rng.int(12, 28);
      const totalDist = vMs * totalSec;
      const trainLen = Math.round((totalDist * rng.pick([0.4, 0.5, 0.6])) / 10) * 10;
      const platLen = totalDist - trainLen;
      const askPlat = rng.next() < 0.45 && platLen >= 50;

      if (!askPlat) {
        const choices = buildNumericChoices(rng, totalSec, [-5, -3, -2, 2, 3, 5, 6], {
          suffixEn: ' sec',
          suffixBn: ' সেকেন্ড',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A ${trainLen} m long train running at ${vKmh} km/h crosses a ${platLen} m long platform. Find the time taken.`,
          `${toBn(trainLen)} মিটার দীর্ঘ একটি ট্রেন ${toBn(vKmh)} কিমি/ঘণ্টা বেগে ${toBn(platLen)} মিটার দীর্ঘ একটি প্ল্যাটফর্ম কত সময়ে অতিক্রম করবে?`,
          choices,
          `Short Trick: Speed = ${vKmh}×5/18 = ${vMs} m/s. Total distance = ${trainLen}+${platLen} = ${totalDist} m. Time = ${totalDist}/${vMs} = ${totalSec} sec.`,
          `শর্ট ট্রিক: বেগ = ${toBn(vKmh)}×৫/১৮ = ${toBn(vMs)} মি/সে। মোট দূরত্ব = ${toBn(trainLen)}+${toBn(platLen)} = ${toBn(totalDist)} মি। সময় = ${toBn(totalDist)}/${toBn(vMs)} = ${toBn(totalSec)} সেকেন্ড।`
        );
      } else {
        const choices = buildNumericChoices(rng, platLen, [-50, -30, -20, 20, 30, 50, 60], {
          suffixEn: ' m',
          suffixBn: ' মিটার',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A ${trainLen} m long train running at ${vKmh} km/h crosses a platform in ${totalSec} seconds. Find the length of the platform.`,
          `${toBn(trainLen)} মিটার লম্বা একটি ট্রেন ${toBn(vKmh)} কিমি/ঘণ্টা বেগে ${toBn(totalSec)} সেকেন্ডে একটি প্ল্যাটফর্ম অতিক্রম করে। প্ল্যাটফর্মের দৈর্ঘ্য কত?`,
          choices,
          `Short Trick: Speed = ${vMs} m/s. Total distance = ${vMs}×${totalSec} = ${totalDist} m. Platform = ${totalDist} − ${trainLen} = ${platLen} m.`,
          `শর্ট ট্রিক: বেগ = ${toBn(vMs)} মি/সে। মোট দূরত্ব = ${toBn(vMs)}×${toBn(totalSec)} = ${toBn(totalDist)} মি। প্ল্যাটফর্ম = ${toBn(totalDist)} − ${toBn(trainLen)} = ${toBn(platLen)} মিটার।`
        );
      }
    }

    case 'std_boat_stream': {
      const boat = rng.int(8, 20);
      const stream = rng.int(2, Math.min(6, boat - 4));
      const down = boat + stream;
      const up = boat - stream;
      const variant = rng.int(0, 1);

      if (variant === 0) {
        const askBoat = rng.next() < 0.55;
        const ans = askBoat ? boat : stream;
        const choices = buildNumericChoices(rng, ans, [-3, -2, -1, 1, 2, 3, 4], {
          suffixEn: ' km/h',
          suffixBn: ' কিমি/ঘণ্টা',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A boat travels downstream at ${down} km/h and upstream at ${up} km/h. Find the speed of the ${askBoat ? 'boat in still water' : 'stream'}.`,
          `একটি নৌকা স্রোতের অনুকূলে ${toBn(down)} কিমি/ঘণ্টা এবং প্রতিকূলে ${toBn(up)} কিমি/ঘণ্টা বেগে চলে। ${askBoat ? 'স্থির জলে নৌকার বেগ' : 'স্রোতের বেগ'} কত?`,
          choices,
          askBoat
            ? `Short Trick: Boat speed = (Down + Up)/2 = (${down} + ${up})/2 = ${boat} km/h.`
            : `Short Trick: Stream speed = (Down − Up)/2 = (${down} − ${up})/2 = ${stream} km/h.`,
          askBoat
            ? `শর্ট ট্রিক: নৌকার বেগ = (অনুকূল + প্রতিকূল)/২ = (${toBn(down)} + ${toBn(up)})/২ = ${toBn(boat)} কিমি/ঘণ্টা।`
            : `শর্ট ট্রিক: স্রোতের বেগ = (অনুকূল − প্রতিকূল)/২ = (${toBn(down)} − ${toBn(up)})/২ = ${toBn(stream)} কিমি/ঘণ্টা।`
        );
      } else {
        const isDown = rng.next() < 0.5;
        const speed = isDown ? down : up;
        const hrs = rng.int(2, 6);
        const dist = speed * hrs;
        const choices = buildNumericChoices(rng, hrs, [-2, -1, 1, 2, 3, 4], {
          suffixEn: ' hrs',
          suffixBn: ' ঘণ্টা',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A boat's speed in still water is ${boat} km/h and the stream speed is ${stream} km/h. How long will it take to travel ${dist} km ${isDown ? 'downstream' : 'upstream'}?`,
          `স্থির জলে নৌকার বেগ ${toBn(boat)} কিমি/ঘণ্টা এবং স্রোতের বেগ ${toBn(stream)} কিমি/ঘণ্টা। স্রোতের ${isDown ? 'অনুকূলে' : 'প্রতিকূলে'} ${toBn(dist)} কিমি যেতে কত সময় লাগবে?`,
          choices,
          `Short Trick: Effective speed = ${boat} ${isDown ? '+' : '−'} ${stream} = ${speed} km/h. Time = ${dist}/${speed} = ${hrs} hours.`,
          `শর্ট ট্রিক: কার্যকর বেগ = ${toBn(boat)} ${isDown ? '+' : '−'} ${toBn(stream)} = ${toBn(speed)} কিমি/ঘণ্টা। সময় = ${toBn(dist)}/${toBn(speed)} = ${toBn(hrs)} ঘণ্টা।`
        );
      }
    }

    /* ================================================================
     * CHAPTER 13: NUMBER SYSTEM & HCF/LCM
     * ================================================================ */
    case 'ns_divisibility': {
      const byNine = rng.next() < 0.55;
      if (byNine) {
        const d1 = rng.int(1, 9);
        const d2 = rng.int(0, 9);
        const d3 = rng.int(1, 9);
        const d4 = rng.int(0, 9);
        const sum = d1 + d2 + d3 + d4;
        const missing = (9 - (sum % 9)) % 9;
        const numStr = `${d1}${d2}*${d3}${d4}`;
        const choices = buildNumericChoices(rng, missing, [-3, -2, -1, 1, 2, 3, 4], {
          allowZero: true,
          maxVal: 9,
        });
        return makeQuestion(
          templateId,
          difficulty,
          `If the 5-digit number ${numStr} is completely divisible by 9, what is the smallest digit that replaces '*'?`,
          `${toBn(numStr)} সংখ্যাটি ৯ দ্বারা সম্পূর্ণ বিভাজ্য হলে '*' চিহ্নের স্থানে ক্ষুদ্রতম কোন অঙ্ক বসবে?`,
          choices,
          `Short Trick (Rule of 9): Sum of known digits = ${d1}+${d2}+${d3}+${d4} = ${sum}. Next multiple of 9 is ${sum + missing}, so * = ${missing}.`,
          `শর্ট ট্রিক (৯-এর নিয়ম): অঙ্কগুলোর যোগফল = ${toBn(d1)}+${toBn(d2)}+${toBn(d3)}+${toBn(d4)} = ${toBn(sum)}। ৯ দ্বারা বিভাজ্য করতে * = ${toBn(missing)}।`
        );
      } else {
        const d1 = rng.int(1, 8);
        const d2 = rng.int(2, 9);
        const d4 = rng.int(2, 9);
        const d5 = rng.int(1, 8);
        const oddKnown = d1 + d5;
        const evenSum = d2 + d4;
        let missing = (evenSum - oddKnown) % 11;
        if (missing < 0) missing += 11;
        if (missing > 9) {
          const adjD2 = Math.max(0, d2 - 2);
          const adjEven = adjD2 + d4;
          missing = (((adjEven - oddKnown) % 11) + 11) % 11;
          const numStr = `${d1}${adjD2}*${d4}${d5}`;
          const choices = buildNumericChoices(rng, missing, [-3, -2, -1, 1, 2, 3, 4], {
            allowZero: true,
            maxVal: 9,
          });
          return makeQuestion(
            templateId,
            difficulty,
            `If the number ${numStr} is divisible by 11, find the digit in place of '*'.`,
            `${toBn(numStr)} সংখ্যাটি ১১ দ্বারা বিভাজ্য হলে '*' এর মান কত?`,
            choices,
            `Short Trick (Rule of 11): (Odd-place sum) − (Even-place sum) = 0 or 11. (${d1}+*+${d5}) − (${adjD2}+${d4}) = 0 (mod 11) ⇒ * = ${missing}.`,
            `শর্ট ট্রিক (১১-এর নিয়ম): বিজোড় স্থানের যোগফল − জোড় স্থানের যোগফল = ০ বা ১১। (${toBn(d1)}+*+${toBn(d5)}) − (${toBn(adjD2)}+${toBn(d4)}) = ০ (mod ১১) ⇒ * = ${toBn(missing)}।`
          );
        }
        const numStr = `${d1}${d2}*${d4}${d5}`;
        const choices = buildNumericChoices(rng, missing, [-3, -2, -1, 1, 2, 3, 4], {
          allowZero: true,
          maxVal: 9,
        });
        return makeQuestion(
          templateId,
          difficulty,
          `If the number ${numStr} is divisible by 11, find the digit in place of '*'.`,
          `${toBn(numStr)} সংখ্যাটি ১১ দ্বারা বিভাজ্য হলে '*' এর মান কত?`,
          choices,
          `Short Trick (Rule of 11): (${d1}+*+${d5}) − (${d2}+${d4}) is a multiple of 11 ⇒ * = ${missing}.`,
          `শর্ট ট্রিক (১১-এর নিয়ম): (${toBn(d1)}+*+${toBn(d5)}) − (${toBn(d2)}+${toBn(d4)}) ১১-এর গুণিতক ⇒ * = ${toBn(missing)}।`
        );
      }
    }

    case 'ns_unit_digit': {
      const lastDigit = rng.pick([2, 3, 4, 7, 8, 9]);
      const prefix = rng.int(1, 55);
      const base = prefix * 10 + lastDigit;
      const exp = rng.int(17, difficulty === 'hard' ? 149 : 79);
      const rem = exp % 4;
      const effExp = rem === 0 ? 4 : rem;
      const unitDigit = Math.pow(lastDigit, effExp) % 10;
      const choices = buildNumericChoices(rng, unitDigit, [-4, -3, -2, -1, 1, 2, 3, 4], {
        allowZero: false,
        maxVal: 9,
      });
      return makeQuestion(
        templateId,
        difficulty,
        `What is the unit digit of (${base})^${exp}?`,
        `(${toBn(base)})^${toBn(exp)}-এর এককের ঘরের অঙ্কটি কত হবে?`,
        choices,
        `Short Trick: Divide exponent by 4: ${exp} ÷ 4 gives remainder ${rem} (use ${effExp}). Unit digit of ${lastDigit}^${effExp} = ${unitDigit}.`,
        `শর্ট ট্রিক: ঘাতকে ৪ দিয়ে ভাগ করুন: ${toBn(exp)} ÷ ৪-এর ভাগশেষ ${toBn(rem)} (তাই ঘাত ${toBn(effExp)})। ${toBn(lastDigit)}^${toBn(effExp)}-এর এককের অঙ্ক = ${toBn(unitDigit)}।`
      );
    }

    case 'ns_remainder': {
      const divisors: [number, number][] = [
        [36, 9],
        [45, 9],
        [56, 7],
        [64, 8],
        [72, 12],
        [84, 14],
        [91, 13],
        [96, 16],
        [108, 12],
        [121, 11],
      ];
      const [d1, d2] = rng.pick(divisors);
      const r1 = rng.int(d2 + 2, d1 - 3);
      const ans = r1 % d2;
      const choices = buildNumericChoices(rng, ans, [-3, -2, -1, 1, 2, 3, 4], {
        allowZero: true,
        maxVal: d2 - 1,
      });
      return makeQuestion(
        templateId,
        difficulty,
        `When a number is divided by ${d1}, it leaves a remainder of ${r1}. What will be the remainder when the same number is divided by ${d2}?`,
        `একটি সংখ্যাকে ${toBn(d1)} দিয়ে ভাগ করলে ${toBn(r1)} ভাগশেষ থাকে। ওই সংখ্যাটিকে ${toBn(d2)} দিয়ে ভাগ করলে কত ভাগশেষ থাকবে?`,
        choices,
        `Short Trick: Since ${d1} is divisible by ${d2}, just divide the first remainder by ${d2}: ${r1} ÷ ${d2} leaves remainder ${ans}.`,
        `শর্ট ট্রিক: যেহেতু ${toBn(d1)} সংখ্যাটি ${toBn(d2)} দ্বারা বিভাজ্য, সরাসরি প্রথম ভাগশেষকে ভাগ করুন: ${toBn(r1)} ÷ ${toBn(d2)} ⇒ ভাগশেষ = ${toBn(ans)}।`
      );
    }

    case 'ns_lcm_hcf': {
      const coprimes: [number, number][] = [
        [2, 3],
        [3, 4],
        [3, 5],
        [4, 5],
        [5, 6],
        [5, 7],
        [4, 7],
        [3, 7],
      ];
      const [r1, r2] = rng.pick(coprimes);
      const hcf = rng.int(3, difficulty === 'hard' ? 14 : 9);
      const n1 = r1 * hcf;
      const n2 = r2 * hcf;
      const lcmVal = lcm(n1, n2);
      const askSecond = rng.next() < 0.55;

      if (askSecond) {
        const choices = buildNumericChoices(rng, n2, [-12, -8, -4, 4, 8, 12, 16]);
        return makeQuestion(
          templateId,
          difficulty,
          `The HCF and LCM of two numbers are ${hcf} and ${lcmVal} respectively. If one number is ${n1}, find the other number.`,
          `দুটি সংখ্যার গ.সা.গু ${toBn(hcf)} এবং ল.সা.গু ${toBn(lcmVal)}। একটি সংখ্যা ${toBn(n1)} হলে অপর সংখ্যাটি কত?`,
          choices,
          `Short Trick: Second Number = (HCF × LCM) / First = (${hcf} × ${lcmVal}) / ${n1} = ${n2}.`,
          `শর্ট ট্রিক: অপর সংখ্যা = (গ.সা.গু × ল.সা.গু) / প্রথম সংখ্যা = (${toBn(hcf)} × ${toBn(lcmVal)}) / ${toBn(n1)} = ${toBn(n2)}।`
        );
      } else {
        const choices = buildNumericChoices(rng, lcmVal, [-24, -12, -6, 6, 12, 18, 24]);
        return makeQuestion(
          templateId,
          difficulty,
          `Two numbers are in the ratio ${r1} : ${r2} and their HCF is ${hcf}. What is their LCM?`,
          `দুটি সংখ্যার অনুপাত ${toBn(r1)} : ${toBn(r2)} এবং তাদের গ.সা.গু ${toBn(hcf)}। সংখ্যা দুটির ল.সা.গু কত?`,
          choices,
          `Short Trick: For coprime ratio a:b, LCM = a × b × HCF = ${r1} × ${r2} × ${hcf} = ${lcmVal}.`,
          `শর্ট ট্রিক: পরস্পর মৌলিক অনুপাত a:b হলে ল.সা.গু = a × b × গ.সা.গু = ${toBn(r1)} × ${toBn(r2)} × ${toBn(hcf)} = ${toBn(lcmVal)}।`
        );
      }
    }

    /* ================================================================
     * CHAPTER 14: SIMPLIFICATION & BODMAS
     * ================================================================ */
    case 'simp_bodmas': {
      const div = rng.int(3, 12);
      const quot = rng.int(4, 15);
      const dividend = div * quot;
      const m1 = rng.int(3, 12);
      const m2 = rng.int(3, 9);
      const sub = rng.int(5, 25);
      const addVal = rng.int(6, 30);

      if (rng.next() < 0.5) {
        const ans = quot + m1 * m2 - sub;
        const expr = `${dividend} ÷ ${div} + ${m1} × ${m2} − ${sub}`;
        const choices = buildNumericChoices(rng, ans, [-12, -6, -4, 4, 6, 10, 14]);
        return makeQuestion(
          templateId,
          difficulty,
          `Simplify using BODMAS: ${expr} = ?`,
          `BODMAS নিয়মে সরল করুন: ${toBn(expr)} = ?`,
          choices,
          `Short Trick (BODMAS): First divide (${dividend}÷${div}=${quot}) & multiply (${m1}×${m2}=${m1 * m2}). Then ${quot} + ${m1 * m2} − ${sub} = ${ans}.`,
          `শর্ট ট্রিক (BODMAS): আগে ভাগ (${toBn(dividend)}÷${toBn(div)}=${toBn(quot)}) ও গুণ (${toBn(m1)}×${toBn(m2)}=${toBn(m1 * m2)})। তারপর ${toBn(quot)} + ${toBn(m1 * m2)} − ${toBn(sub)} = ${toBn(ans)}।`
        );
      } else {
        const b1 = rng.int(6, 18);
        const b2 = rng.int(4, 14);
        const bracket = b1 + b2;
        const ans = bracket * m2 - quot + addVal;
        const expr = `(${b1} + ${b2}) × ${m2} − ${dividend} ÷ ${div} + ${addVal}`;
        const choices = buildNumericChoices(rng, ans, [-15, -10, -5, 5, 10, 15, 20]);
        return makeQuestion(
          templateId,
          difficulty,
          `Find the value of: ${expr}`,
          `মান নির্ণয় করুন: ${toBn(expr)}`,
          choices,
          `Short Trick (BODMAS): Bracket (${b1}+${b2}=${bracket}) × ${m2} = ${bracket * m2}; Division = ${quot}. Result = ${bracket * m2} − ${quot} + ${addVal} = ${ans}.`,
          `শর্ট ট্রিক (BODMAS): বন্ধনী (${toBn(b1)}+${toBn(b2)}=${toBn(bracket)}) × ${toBn(m2)} = ${toBn(bracket * m2)}; ভাগ = ${toBn(quot)}। উত্তর = ${toBn(bracket * m2)} − ${toBn(quot)} + ${toBn(addVal)} = ${toBn(ans)}।`
        );
      }
    }

    case 'simp_roots_indices': {
      const subType = rng.int(0, 2);
      if (subType === 0) {
        const a = rng.int(9, 25);
        const b = rng.int(3, 9);
        const c = rng.int(4, Math.min(12, a + b - 2));
        const ans = a + b - c;
        const choices = buildNumericChoices(rng, ans, [-5, -3, -2, 2, 3, 5, 6]);
        return makeQuestion(
          templateId,
          difficulty,
          `Simplify: √${a * a} + ∛${b * b * b} − √${c * c} = ?`,
          `সরল করুন: √${toBn(a * a)} + ∛${toBn(b * b * b)} − √${toBn(c * c)} = ?`,
          choices,
          `Short Trick: √${a * a} = ${a}, ∛${b * b * b} = ${b}, √${c * c} = ${c}. So ${a} + ${b} − ${c} = ${ans}.`,
          `শর্ট ট্রিক: √${toBn(a * a)} = ${toBn(a)}, ∛${toBn(b * b * b)} = ${toBn(b)}, √${toBn(c * c)} = ${toBn(c)}। তাই ${toBn(a)} + ${toBn(b)} − ${toBn(c)} = ${toBn(ans)}।`
        );
      } else if (subType === 1) {
        const base = rng.pick([2, 3, 5, 7]);
        const m = rng.int(4, 12);
        const n = rng.int(3, 9);
        const p = rng.int(2, m + n - 2);
        const ans = m + n - p;
        const choices = buildNumericChoices(rng, ans, [-3, -2, -1, 1, 2, 3, 4]);
        return makeQuestion(
          templateId,
          difficulty,
          `If ${base}^${m} × ${base}^${n} ÷ ${base}^${p} = ${base}^x, find the value of x.`,
          `যদি ${toBn(base)}^${toBn(m)} × ${toBn(base)}^${toBn(n)} ÷ ${toBn(base)}^${toBn(p)} = ${toBn(base)}^x হয়, তবে x-এর মান কত?`,
          choices,
          `Short Trick (Indices): Same base ⇒ add powers on × and subtract on ÷. x = ${m} + ${n} − ${p} = ${ans}.`,
          `শর্ট ট্রিক (সূচক): নিধান সমান হলে গুণে ঘাত যোগ ও ভাগে বিয়োগ হয়। x = ${toBn(m)} + ${toBn(n)} − ${toBn(p)} = ${toBn(ans)}।`
        );
      } else {
        const d1 = rng.pick([3, 4, 5, 6, 8]);
        const n1 = rng.int(1, d1 - 1);
        const mult1 = rng.int(4, 15);
        const x = d1 * mult1;
        const d2 = rng.pick([3, 4, 5, 7]);
        const n2 = rng.int(1, d2 - 1);
        const mult2 = rng.int(3, 12);
        const y = d2 * mult2;
        const ans = n1 * mult1 + n2 * mult2;
        const choices = buildNumericChoices(rng, ans, [-10, -6, -4, 4, 6, 8, 12]);
        return makeQuestion(
          templateId,
          difficulty,
          `Find the value of: (${n1}/${d1}) of ${x} + (${n2}/${d2}) of ${y}`,
          `মান নির্ণয় করুন: ${toBn(x)}-এর (${toBn(n1)}/${toBn(d1)}) + ${toBn(y)}-এর (${toBn(n2)}/${toBn(d2)})`,
          choices,
          `Short Trick: (${n1}/${d1})×${x} = ${n1 * mult1} and (${n2}/${d2})×${y} = ${n2 * mult2}. Sum = ${ans}.`,
          `শর্ট ট্রিক: (${toBn(n1)}/${toBn(d1)})×${toBn(x)} = ${toBn(n1 * mult1)} এবং (${toBn(n2)}/${toBn(d2)})×${toBn(y)} = ${toBn(n2 * mult2)}। যোগফল = ${toBn(ans)}।`
        );
      }
    }

    /* ================================================================
     * CHAPTER 15: ALGEBRA & AGE PROBLEMS
     * ================================================================ */
    case 'alg_reciprocal_identity': {
      const mode = rng.int(0, 2);
      if (mode === 0) {
        const k = rng.int(3, 14);
        const ans = k * k - 2;
        const choices = buildNumericChoices(rng, ans, [-6, -4, -2, 2, 4, 6, 8]);
        return makeQuestion(
          templateId,
          difficulty,
          `If x + (1/x) = ${k}, what is the value of x² + (1/x²)?`,
          `যদি x + (১/x) = ${toBn(k)} হয়, তবে x² + (১/x²)-এর মান কত?`,
          choices,
          `Short Trick: If x + 1/x = k, then x² + 1/x² = k² − 2 = ${k}² − 2 = ${ans}.`,
          `শর্ট ট্রিক: x + ১/x = k হলে x² + ১/x² = k² − ২ = ${toBn(k)}² − ২ = ${toBn(ans)}।`
        );
      } else if (mode === 1) {
        const k = rng.int(3, 13);
        const ans = k * k + 2;
        const choices = buildNumericChoices(rng, ans, [-6, -4, -2, 2, 4, 6, 8]);
        return makeQuestion(
          templateId,
          difficulty,
          `If x − (1/x) = ${k}, what is the value of x² + (1/x²)?`,
          `যদি x − (১/x) = ${toBn(k)} হয়, তবে x² + (১/x²)-এর মান কত?`,
          choices,
          `Short Trick: If x − 1/x = k, then x² + 1/x² = k² + 2 = ${k}² + 2 = ${ans}.`,
          `শর্ট ট্রিক: x − ১/x = k হলে x² + ১/x² = k² + ২ = ${toBn(k)}² + ২ = ${toBn(ans)}।`
        );
      } else {
        const k = rng.int(3, 8);
        const ans = k * k * k - 3 * k;
        const choices = buildNumericChoices(rng, ans, [-18, -9, -6, 6, 9, 12, 18]);
        return makeQuestion(
          templateId,
          difficulty,
          `If x + (1/x) = ${k}, find the value of x³ + (1/x³).`,
          `যদি x + (১/x) = ${toBn(k)} হয়, তবে x³ + (১/x³)-এর মান নির্ণয় করুন।`,
          choices,
          `Short Trick: If x + 1/x = k, then x³ + 1/x³ = k³ − 3k = ${k}³ − 3(${k}) = ${ans}.`,
          `শর্ট ট্রিক: x + ১/x = k হলে x³ + ১/x³ = k³ − ৩k = ${toBn(k)}³ − ৩(${toBn(k)}) = ${toBn(ans)}।`
        );
      }
    }

    case 'alg_linear_age': {
      const sub = rng.int(0, 2);
      if (sub === 0) {
        const templates: [number, number, number][] = [
          [3, 4, 1],
          [4, 5, 1],
          [2, 3, 1],
          [5, 6, 1],
          [3, 5, 2],
          [4, 7, 1],
          [5, 7, 2],
        ];
        const [a, b, k] = rng.pick(templates);
        const u = rng.int(3, 9);
        const years = k * u;
        const na = a + k;
        const nb = b + k;
        const g = gcd(na, nb);
        const ra = na / g;
        const rb = nb / g;
        const ageA = a * u;
        const choices = buildNumericChoices(rng, ageA, [-8, -6, -4, 4, 6, 8, 10], {
          suffixEn: ' yrs',
          suffixBn: ' বছর',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `The present ages of A and B are in the ratio ${a} : ${b}. After ${years} years, their ages will be in the ratio ${ra} : ${rb}. What is A's present age?`,
          `A ও B-এর বর্তমান বয়সের অনুপাত ${toBn(a)} : ${toBn(b)}। ${toBn(years)} বছর পর তাদের বয়সের অনুপাত ${toBn(ra)} : ${toBn(rb)} হলে A-এর বর্তমান বয়স কত?`,
          choices,
          `Short Trick: Ratio grows from ${a}:${b} to ${na}:${nb} (+${k} units = ${years} yrs ⇒ 1 unit = ${u} yrs). A's age = ${a} × ${u} = ${ageA} years.`,
          `শর্ট ট্রিক: অনুপাত ${toBn(a)}:${toBn(b)} থেকে ${toBn(na)}:${toBn(nb)} হয়েছে (+${toBn(k)} একক = ${toBn(years)} বছর ⇒ ১ একক = ${toBn(u)} বছর)। A-এর বয়স = ${toBn(a)} × ${toBn(u)} = ${toBn(ageA)} বছর।`
        );
      } else if (sub === 1) {
        const x = rng.int(4, 20);
        const a = rng.int(4, 10);
        const c = rng.int(2, a - 1);
        const b = rng.int(3, 22);
        const d = (a - c) * x + b;
        const choices = buildNumericChoices(rng, x, [-4, -3, -2, -1, 1, 2, 3, 4]);
        return makeQuestion(
          templateId,
          difficulty,
          `Solve for x: ${a}x + ${b} = ${c}x + ${d}`,
          `x-এর মান নির্ণয় করুন: ${toBn(a)}x + ${toBn(b)} = ${toBn(c)}x + ${toBn(d)}`,
          choices,
          `Short Trick: (${a} − ${c})x = ${d} − ${b} ⇒ ${a - c}x = ${d - b} ⇒ x = ${x}.`,
          `শর্ট ট্রিক: (${toBn(a)} − ${toBn(c)})x = ${toBn(d)} − ${toBn(b)} ⇒ ${toBn(a - c)}x = ${toBn(d - b)} ⇒ x = ${toBn(x)}।`
        );
      } else {
        // Father & Son sum and difference of ages
        const son = rng.int(10, 22);
        const diff = rng.int(22, 32);
        const father = son + diff;
        const sum = father + son;
        const askFather = rng.next() < 0.5;
        const ans = askFather ? father : son;
        const choices = buildNumericChoices(rng, ans, [-6, -4, -2, 2, 4, 6, 8], {
          suffixEn: ' yrs',
          suffixBn: ' বছর',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `The sum of the present ages of a father and his son is ${sum} years, and the father is ${diff} years older than the son. Find the ${askFather ? "father's" : "son's"} present age.`,
          `পিতা ও পুত্রের বর্তমান বয়সের সমষ্টি ${toBn(sum)} বছর এবং পিতা পুত্রের চেয়ে ${toBn(diff)} বছরের বড়। ${askFather ? 'পিতার' : 'পুত্রের'} বর্তমান বয়স কত?`,
          choices,
          askFather
            ? `Short Trick: Father = (Sum + Diff)/2 = (${sum} + ${diff})/2 = ${father} years.`
            : `Short Trick: Son = (Sum − Diff)/2 = (${sum} − ${diff})/2 = ${son} years.`,
          askFather
            ? `শর্ট ট্রিক: পিতার বয়স = (সমষ্টি + পার্থক্য)/২ = (${toBn(sum)} + ${toBn(diff)})/২ = ${toBn(father)} বছর।`
            : `শর্ট ট্রিক: পুত্রের বয়স = (সমষ্টি − পার্থক্য)/২ = (${toBn(sum)} − ${toBn(diff)})/২ = ${toBn(son)} বছর।`
        );
      }
    }

    /* ================================================================
     * CHAPTER 16: MENSURATION & GEOMETRY
     * ================================================================ */
    case 'mens_2d_shapes': {
      const shape = rng.int(0, 2);
      if (shape === 0) {
        const r = rng.pick([7, 14, 21, 28]);
        const askArea = rng.next() < 0.6;
        if (askArea) {
          const area = (22 * r * r) / 7;
          const choices = buildNumericChoices(
            rng,
            area,
            [-88, -44, -22, 22, 44, 66, 88],
            { suffixEn: ' cm²', suffixBn: ' বর্গসেমি' }
          );
          return makeQuestion(
            templateId,
            difficulty,
            `Find the area of a circle whose radius is ${r} cm. (Use π = 22/7)`,
            `${toBn(r)} সেমি ব্যাসার্ধবিশিষ্ট একটি বৃত্তের ক্ষেত্রফল কত? (π = ২২/৭ ধরুন)`,
            choices,
            `Short Trick: Area = πr² = (22/7) × ${r} × ${r} = ${area} cm².`,
            `শর্ট ট্রিক: ক্ষেত্রফল = πr² = (২২/৭) × ${toBn(r)} × ${toBn(r)} = ${toBn(area)} বর্গসেমি।`
          );
        } else {
          const circum = (2 * 22 * r) / 7;
          const choices = buildNumericChoices(
            rng,
            circum,
            [-22, -14, -8, 8, 14, 22, 28],
            { suffixEn: ' cm', suffixBn: ' সেমি' }
          );
          return makeQuestion(
            templateId,
            difficulty,
            `What is the circumference of a circle of radius ${r} cm? (Use π = 22/7)`,
            `${toBn(r)} সেমি ব্যাসার্ধবিশিষ্ট একটি বৃত্তের পরিধি কত? (π = ২২/৭ ধরুন)`,
            choices,
            `Short Trick: Circumference = 2πr = 2 × (22/7) × ${r} = ${circum} cm.`,
            `শর্ট ট্রিক: পরিধি = ২πr = ২ × (২২/৭) × ${toBn(r)} = ${toBn(circum)} সেমি।`
          );
        }
      } else if (shape === 1) {
        const triples: [number, number, number][] = [
          [6, 8, 10],
          [5, 12, 13],
          [8, 15, 17],
          [9, 12, 15],
          [12, 16, 20],
          [7, 24, 25],
        ];
        const [b, l, diag] = rng.pick(triples);
        const askDiag = rng.next() < 0.55;
        if (askDiag) {
          const choices = buildNumericChoices(rng, diag, [-4, -3, -2, 2, 3, 4, 5], {
            suffixEn: ' cm',
            suffixBn: ' সেমি',
          });
          return makeQuestion(
            templateId,
            difficulty,
            `A rectangle has length ${l} cm and breadth ${b} cm. Find the length of its diagonal.`,
            `একটি আয়তক্ষেত্রের দৈর্ঘ্য ${toBn(l)} সেমি এবং প্রস্থ ${toBn(b)} সেমি হলে তার কর্ণের দৈর্ঘ্য কত?`,
            choices,
            `Short Trick: Diagonal = √(l² + b²) = √(${l}² + ${b}²) = √${l * l + b * b} = ${diag} cm.`,
            `শর্ট ট্রিক: কর্ণ = √(দৈর্ঘ্য² + প্রস্থ²) = √(${toBn(l)}² + ${toBn(b)}²) = ${toBn(diag)} সেমি।`
          );
        } else {
          const perim = 2 * (l + b);
          const choices = buildNumericChoices(rng, perim, [-10, -6, -4, 4, 6, 8, 12], {
            suffixEn: ' cm',
            suffixBn: ' সেমি',
          });
          return makeQuestion(
            templateId,
            difficulty,
            `Find the perimeter of a rectangle with length ${l} cm and breadth ${b} cm.`,
            `${toBn(l)} সেমি দৈর্ঘ্য ও ${toBn(b)} সেমি প্রস্থবিশিষ্ট আয়তক্ষেত্রের পরিসীমা কত?`,
            choices,
            `Short Trick: Perimeter = 2(l + b) = 2(${l} + ${b}) = ${perim} cm.`,
            `শর্ট ট্রিক: পরিসীমা = ২(দৈর্ঘ্য + প্রস্থ) = ২(${toBn(l)} + ${toBn(b)}) = ${toBn(perim)} সেমি।`
          );
        }
      } else {
        const base = rng.int(4, 18) * 2;
        const height = rng.int(5, 18);
        const area = (base * height) / 2;
        const choices = buildNumericChoices(
          rng,
          area,
          [-24, -16, -8, 8, 12, 16, 24],
          { suffixEn: ' cm²', suffixBn: ' বর্গসেমি' }
        );
        return makeQuestion(
          templateId,
          difficulty,
          `A triangle has a base of ${base} cm and height of ${height} cm. Find its area.`,
          `একটি ত্রিভুজের ভূমি ${toBn(base)} সেমি এবং উচ্চতা ${toBn(height)} সেমি হলে তার ক্ষেত্রফল কত?`,
          choices,
          `Short Trick: Area of Triangle = ½ × base × height = ½ × ${base} × ${height} = ${area} cm².`,
          `শর্ট ট্রিক: ত্রিভুজের ক্ষেত্রফল = ½ × ভূমি × উচ্চতা = ½ × ${toBn(base)} × ${toBn(height)} = ${toBn(area)} বর্গসেমি।`
        );
      }
    }

    case 'mens_3d_solids': {
      const isCylinder = rng.next() < 0.55;
      if (isCylinder) {
        const r = rng.pick([7, 14]);
        const h = rng.int(4, r === 7 ? 16 : 10);
        const askVol = rng.next() < 0.55;
        if (askVol) {
          const vol = (22 * r * r * h) / 7;
          const choices = buildNumericChoices(
            rng,
            vol,
            [-308, -154, -88, 88, 154, 308],
            { suffixEn: ' cm³', suffixBn: ' ঘনসেমি' }
          );
          return makeQuestion(
            templateId,
            difficulty,
            `Find the volume of a right circular cylinder with radius ${r} cm and height ${h} cm. (π = 22/7)`,
            `${toBn(r)} সেমি ব্যাসার্ধ ও ${toBn(h)} সেমি উচ্চতাবিশিষ্ট একটি লম্ব বৃত্তাকার চোঙের (Cylinder) আয়তন কত? (π = ২২/৭)`,
            choices,
            `Short Trick: Volume = πr²h = (22/7) × ${r} × ${r} × ${h} = ${vol} cm³.`,
            `শর্ট ট্রিক: আয়তন = πr²h = (২২/৭) × ${toBn(r)} × ${toBn(r)} × ${toBn(h)} = ${toBn(vol)} ঘনসেমি।`
          );
        } else {
          const csa = (2 * 22 * r * h) / 7;
          const choices = buildNumericChoices(
            rng,
            csa,
            [-88, -44, -22, 22, 44, 88],
            { suffixEn: ' cm²', suffixBn: ' বর্গসেমি' }
          );
          return makeQuestion(
            templateId,
            difficulty,
            `Find the curved surface area of a cylinder of radius ${r} cm and height ${h} cm. (π = 22/7)`,
            `${toBn(r)} সেমি ব্যাসার্ধ ও ${toBn(h)} সেমি উচ্চতাবিশিষ্ট একটি চোঙের বক্রতলের ক্ষেত্রফল কত? (π = ২২/৭)`,
            choices,
            `Short Trick: CSA = 2πrh = 2 × (22/7) × ${r} × ${h} = ${csa} cm².`,
            `শর্ট ট্রিক: বক্রতলের ক্ষেত্রফল = ২πrh = ২ × (২২/৭) × ${toBn(r)} × ${toBn(h)} = ${toBn(csa)} বর্গসেমি।`
          );
        }
      } else {
        const side = rng.int(4, 12);
        const askVol = rng.next() < 0.55;
        if (askVol) {
          const vol = side * side * side;
          const choices = buildNumericChoices(
            rng,
            vol,
            [-40, -24, -12, 12, 24, 36, 48],
            { suffixEn: ' cm³', suffixBn: ' ঘনসেমি' }
          );
          return makeQuestion(
            templateId,
            difficulty,
            `What is the volume of a cube whose edge length is ${side} cm?`,
            `${toBn(side)} সেমি বাহুবিশিষ্ট একটি ঘনকের (Cube) আয়তন কত?`,
            choices,
            `Short Trick: Volume of Cube = a³ = ${side}³ = ${vol} cm³.`,
            `শর্ট ট্রিক: ঘনকের আয়তন = a³ = ${toBn(side)}³ = ${toBn(vol)} ঘনসেমি।`
          );
        } else {
          const tsa = 6 * side * side;
          const choices = buildNumericChoices(
            rng,
            tsa,
            [-36, -24, -12, 12, 24, 36, 48],
            { suffixEn: ' cm²', suffixBn: ' বর্গসেমি' }
          );
          return makeQuestion(
            templateId,
            difficulty,
            `Find the total surface area of a cube with side ${side} cm.`,
            `${toBn(side)} সেমি বাহুবিশিষ্ট একটি ঘনকের সমগ্রতলের ক্ষেত্রফল কত?`,
            choices,
            `Short Trick: Total Surface Area = 6a² = 6 × ${side}² = ${tsa} cm².`,
            `শর্ট ট্রিক: সমগ্রতলের ক্ষেত্রফল = ৬a² = ৬ × ${toBn(side)}² = ${toBn(tsa)} বর্গসেমি।`
          );
        }
      }
    }

    /* ================================================================
     * CHAPTER 17: MIXTURE & ALLIGATION
     * ================================================================ */
    case 'mix_alligation': {
      const sub = rng.int(0, 2);
      if (sub === 0) {
        // Milk:Water adding water to change ratio
        const patterns: [number, number, number][] = [
          [3, 1, 2],
          [4, 1, 3],
          [5, 1, 3],
          [3, 2, 3],
          [5, 2, 4],
          [7, 2, 5],
          [5, 3, 5],
          [4, 1, 2],
        ];
        const [m, w1, w2] = rng.pick(patterns);
        const unit = rng.int(4, difficulty === 'hard' ? 16 : 10);
        const totalL = (m + w1) * unit;
        const addedWater = (w2 - w1) * unit;
        const g2 = gcd(m, w2);
        const nm = m / g2;
        const nw = w2 / g2;
        const choices = buildNumericChoices(rng, addedWater, [-8, -6, -4, 4, 6, 8, 10], {
          suffixEn: ' L',
          suffixBn: ' লিটার',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `A ${totalL}-litre mixture contains milk and water in the ratio ${m} : ${w1}. How many litres of water must be added to make the ratio ${nm} : ${nw}?`,
          `${toBn(totalL)} লিটার মিশ্রণে দুধ ও জলের অনুপাত ${toBn(m)} : ${toBn(w1)}। আরও কত লিটার জল মেশালে নতুন অনুপাত ${toBn(nm)} : ${toBn(nw)} হবে?`,
          choices,
          `Short Trick: Milk stays constant (${m} units). 1 unit = ${totalL}/(${m}+${w1}) = ${unit} L. Water increases from ${w1} to ${w2} units ⇒ Added = (${w2}−${w1}) × ${unit} = ${addedWater} L.`,
          `শর্ট ট্রিক: দুধ অপরিবর্তিত (${toBn(m)} একক)। ১ একক = ${toBn(totalL)}/${toBn(m + w1)} = ${toBn(unit)} লিটার। জল ${toBn(w1)} থেকে ${toBn(w2)} একক হয় ⇒ যুক্ত জল = (${toBn(w2)}−${toBn(w1)}) × ${toBn(unit)} = ${toBn(addedWater)} লিটার।`
        );
      } else if (sub === 1) {
        // Weighted average price of mixing two varieties of rice/tea
        const weightPairs: [number, number][] = [
          [2, 3],
          [3, 2],
          [1, 3],
          [3, 1],
          [2, 5],
          [3, 5],
          [1, 4],
          [4, 1],
        ];
        const [q1, q2] = rng.pick(weightPairs);
        const sumQ = q1 + q2;
        const stepP = rng.int(2, 6);
        const p1 = rng.int(25, 65);
        const p2 = p1 + sumQ * stepP; // guarantees exact integer average!
        const avgPrice = (q1 * p1 + q2 * p2) / sumQ;
        const kgMult = rng.int(2, 6);
        const choices = buildNumericChoices(rng, avgPrice, [-8, -5, -3, 3, 5, 8, 10], {
          prefixEn: '₹',
          suffixEn: '/kg',
          suffixBn: '/কেজি',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `${q1 * kgMult} kg of rice at ₹${p1}/kg is mixed with ${q2 * kgMult} kg of rice at ₹${p2}/kg. What is the cost per kg of the mixture?`,
          `₹${toBn(p1)}/কেজি দরের ${toBn(q1 * kgMult)} কেজি চালের সাথে ₹${toBn(p2)}/কেজি দরের ${toBn(q2 * kgMult)} কেজি চাল মেশানো হলে মিশ্রিত চালের প্রতি কেজির দাম কত হবে?`,
          choices,
          `Short Trick (Weighted Avg): Ratio = ${q1}:${q2}. Avg Price = (${q1}×${p1} + ${q2}×${p2}) / (${q1}+${q2}) = ₹${avgPrice}/kg.`,
          `শর্ট ট্রিক: অনুপাত = ${toBn(q1)}:${toBn(q2)}। গড় দাম = (${toBn(q1)}×${toBn(p1)} + ${toBn(q2)}×${toBn(p2)}) / ${toBn(sumQ)} = ₹${toBn(avgPrice)}/কেজি।`
        );
      } else {
        // Alligation quantity ratio: Mix ₹p1/kg and ₹p2/kg to get ₹mean/kg -> ratio = (p2-mean):(mean-p1); given q1, find q2
        const ratios: [number, number][] = [
          [1, 2],
          [2, 3],
          [3, 2],
          [3, 4],
          [2, 5],
          [4, 3],
        ];
        const [r1, r2] = rng.pick(ratios);
        const unitGap = rng.pick([2, 3, 4, 5]);
        const mean = rng.int(40, 80);
        const p1 = mean - r2 * unitGap;
        const p2 = mean + r1 * unitGap;
        const kgMult = rng.int(3, 10);
        const q1 = r1 * kgMult;
        const q2 = r2 * kgMult;
        const choices = buildNumericChoices(rng, q2, [-12, -8, -4, 4, 8, 12, 16], {
          suffixEn: ' kg',
          suffixBn: ' কেজি',
        });
        return makeQuestion(
          templateId,
          difficulty,
          `How many kg of tea worth ₹${p2}/kg must be mixed with ${q1} kg of tea worth ₹${p1}/kg so that the mixture is worth ₹${mean}/kg?`,
          `₹${toBn(p1)}/কেজি দরের ${toBn(q1)} কেজি চায়ের সাথে ₹${toBn(p2)}/কেজি দরের কত কেজি চা মেশালে মিশ্রণের দাম ₹${toBn(mean)}/কেজি হবে?`,
          choices,
          `Short Trick (Alligation): Ratio = (${p2}−${mean}) : (${mean}−${p1}) = ${r1}:${r2}. Since ${r1} units = ${q1} kg, ${r2} units = ${q2} kg.`,
          `শর্ট ট্রিক (অ্যালিগেশন): অনুপাত = (${toBn(p2)}−${toBn(mean)}) : (${toBn(mean)}−${toBn(p1)}) = ${toBn(r1)}:${toBn(r2)}। যেহেতু ${toBn(r1)} একক = ${toBn(q1)} কেজি, তাই ${toBn(r2)} একক = ${toBn(q2)} কেজি।`
        );
      }
    }
  }
}

/**
 * Generates diverse, non-repeating procedural Exam Math questions.
 *
 * - When `chapterId` is a specific chapter (`!== 'all'`), ALL generated questions come strictly
 *   from that chapter with randomized parameters and zero duplicates.
 * - When `chapterId === 'all'` (default), mixes questions evenly across all 17 chapters,
 *   rotating through every chapter before repeating and preventing back-to-back template repeats.
 */
export function generateDynamicExamMathQuestions(
  rng: SeededRandom,
  count: number,
  difficulty: ExamDifficulty,
  excludedSignatures: Set<string>,
  trackRecentHistory = true,
  chapterId: MathChapterId = 'all'
): ExamQuestion[] {
  const out: ExamQuestion[] = [];
  const localSigs = new Set<string>();
  const localPromptKeys = new Set<string>();

  if (chapterId !== 'all') {
    // STRICT SINGLE-CHAPTER GENERATION (all 10 or 20 questions from this exact chapter)
    const chapterTemplates = [...CHAPTER_TEMPLATES[chapterId]];
    const shuffledTemplates = rng.shuffle(chapterTemplates);

    for (let slot = 0; slot < count; slot++) {
      const templateId = shuffledTemplates[slot % shuffledTemplates.length];
      let generated: ExamQuestion | null = null;

      for (let attempt = 0; attempt < 24; attempt++) {
        const candidate = generateSingleExamMath(templateId, rng, difficulty);
        const sig = candidate.id;
        const pKey = hashSig(candidate.questionEn);
        if (
          !localSigs.has(sig) &&
          !localPromptKeys.has(pKey) &&
          (!excludedSignatures.has(sig) || attempt >= 14)
        ) {
          generated = candidate;
          break;
        }
      }

      if (generated) {
        localSigs.add(generated.id);
        localPromptKeys.add(hashSig(generated.questionEn));
        out.push(generated);
      }
    }

    return out;
  }

  // ALL CHAPTERS (MIXED): Evenly mix across all 17 chapters before repeating any chapter
  const recentList = trackRecentHistory ? loadRecentExamMathTemplates() : [];
  const recentSet = new Set<ExamMathTemplateId>(recentList);
  const lastSeenTemplate = recentList.length > 0 ? recentList[recentList.length - 1] : null;

  // Build an ordered list of templates by visiting all 17 chapters in shuffled order per round
  const chapterOrder = rng.shuffle([...CORE_MATH_CHAPTER_IDS]);
  const perChapterQueues: Record<CoreMathChapterId, ExamMathTemplateId[]> = {} as Record<
    CoreMathChapterId,
    ExamMathTemplateId[]
  >;

  for (const ch of chapterOrder) {
    const tList = CHAPTER_TEMPLATES[ch];
    const fresh = rng.shuffle(tList.filter((t) => !recentSet.has(t)));
    const older = rng.shuffle(tList.filter((t) => recentSet.has(t)));
    perChapterQueues[ch] = [...fresh, ...older];
  }

  // Prioritize chapters whose top template was NOT recently seen
  chapterOrder.sort((a, b) => {
    const aRecent = recentSet.has(perChapterQueues[a][0]) ? 1 : 0;
    const bRecent = recentSet.has(perChapterQueues[b][0]) ? 1 : 0;
    return aRecent - bRecent;
  });

  // Construct round-robin schedule across all 17 chapters
  const schedule: ExamMathTemplateId[] = [];
  let round = 0;
  while (schedule.length < count + 8) {
    for (const ch of chapterOrder) {
      const q = perChapterQueues[ch];
      schedule.push(q[round % q.length]);
    }
    round += 1;
  }

  // Ensure first template is never the same as the last template seen in previous session
  if (lastSeenTemplate && schedule.length > 1 && schedule[0] === lastSeenTemplate) {
    const swapIdx = schedule.findIndex((t) => t !== lastSeenTemplate);
    if (swapIdx > 0) {
      [schedule[0], schedule[swapIdx]] = [schedule[swapIdx], schedule[0]];
    }
  }

  let prevTemplate: ExamMathTemplateId | null = lastSeenTemplate;

  for (let slot = 0; slot < count; slot++) {
    let templateId = schedule[slot % schedule.length];
    if (templateId === prevTemplate) {
      templateId = schedule[(slot + 1) % schedule.length];
    }

    let generated: ExamQuestion | null = null;
    for (let attempt = 0; attempt < 12; attempt++) {
      const candidate = generateSingleExamMath(templateId, rng, difficulty);
      const sig = candidate.id;
      const pKey = hashSig(candidate.questionEn);
      if (
        !localSigs.has(sig) &&
        !localPromptKeys.has(pKey) &&
        (!excludedSignatures.has(sig) || attempt >= 7)
      ) {
        generated = candidate;
        break;
      }
    }

    if (generated) {
      localSigs.add(generated.id);
      localPromptKeys.add(hashSig(generated.questionEn));
      out.push(generated);
      prevTemplate = templateId;
    }
  }

  return out;
}

/**
 * Reorders an exam paper so that no two consecutive questions share the same `templateId`
 * (or back-to-back identical template category). Deterministic with `rng`.
 */
export function arrangeWithoutAdjacentTemplates(
  questions: ExamQuestion[],
  rng: SeededRandom
): ExamQuestion[] {
  if (questions.length <= 1) return questions;

  const pool = rng.shuffle([...questions]);
  const result: ExamQuestion[] = [];

  while (pool.length > 0) {
    const prevKey =
      result.length > 0
        ? result[result.length - 1].templateId ??
          `static:${result[result.length - 1].subject}:${result[result.length - 1].id.split('-')[1] ?? ''}`
        : null;

    let pickIdx = pool.findIndex((q) => {
      const key =
        q.templateId ?? `static:${q.subject}:${q.id.split('-')[1] ?? ''}`;
      return key !== prevKey;
    });

    if (pickIdx === -1) {
      pickIdx = 0;
    }

    result.push(pool.splice(pickIdx, 1)[0]);
  }

  return result;
}
