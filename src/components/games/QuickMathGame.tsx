import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Language, MiniGameProps } from '../../types/game';
import { SeededRandom } from '../../utils/rng';

type QuickMathTemplateId =
  | 'pct_change'
  | 'pct_successive'
  | 'profit_loss'
  | 'marked_price'
  | 'simple_interest'
  | 'compound_diff'
  | 'ratio_divide'
  | 'ratio_income_coins'
  | 'avg_consecutive'
  | 'avg_age_runs'
  | 'time_work_ab'
  | 'time_work_pipes'
  | 'speed_convert'
  | 'train_boat'
  | 'ns_divisibility'
  | 'ns_unit_digit'
  | 'ns_lcm_hcf_rem'
  | 'simp_bodmas'
  | 'simp_roots'
  | 'simp_fractions_indices'
  | 'alg_reciprocal'
  | 'alg_linear_age'
  | 'mens_2d_3d'
  | 'mix_partnership';

const ALL_TEMPLATES: readonly QuickMathTemplateId[] = [
  'pct_change',
  'pct_successive',
  'profit_loss',
  'marked_price',
  'simple_interest',
  'compound_diff',
  'ratio_divide',
  'ratio_income_coins',
  'avg_consecutive',
  'avg_age_runs',
  'time_work_ab',
  'time_work_pipes',
  'speed_convert',
  'train_boat',
  'ns_divisibility',
  'ns_unit_digit',
  'ns_lcm_hcf_rem',
  'simp_bodmas',
  'simp_roots',
  'simp_fractions_indices',
  'alg_reciprocal',
  'alg_linear_age',
  'mens_2d_3d',
  'mix_partnership',
];

const RECENT_HISTORY_WINDOW = 8;
const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBn(val: string | number): string {
  return String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

interface QuickMathChoice {
  value: number;
  labelEn: string;
  labelBn: string;
}

interface MathQuestion {
  id: number;
  templateId: QuickMathTemplateId;
  promptEn: string;
  promptBn: string;
  answer: number;
  answerLabelEn: string;
  answerLabelBn: string;
  choices: QuickMathChoice[];
}

function getTemplateLabel(id: QuickMathTemplateId, lang: Language): string {
  const isBn = lang === 'bn';
  switch (id) {
    case 'pct_change':
      return isBn ? 'শতকরা পরিবর্তন' : 'Percentage Change';
    case 'pct_successive':
      return isBn ? 'ক্রমিক ছাড়' : 'Successive Discount';
    case 'profit_loss':
      return isBn ? 'লাভ ও ক্ষতি' : 'Profit & Loss';
    case 'marked_price':
      return isBn ? 'ধার্য মূল্য' : 'Marked Price';
    case 'simple_interest':
      return isBn ? 'সরল সুদ' : 'Simple Interest';
    case 'compound_diff':
      return isBn ? 'চক্রবৃদ্ধি সুদ' : 'Compound Interest';
    case 'ratio_divide':
      return isBn ? 'অনুপাত ভাগ' : 'Ratio Division';
    case 'ratio_income_coins':
      return isBn ? 'আয়-ব্যয় ও মুদ্রা' : 'Income & Coin Ratio';
    case 'avg_consecutive':
      return isBn ? 'ক্রমিক সংখ্যার গড়' : 'Consecutive Average';
    case 'avg_age_runs':
      return isBn ? 'বয়স ও ক্রিকেট গড়' : 'Age & Cricket Avg';
    case 'time_work_ab':
      return isBn ? 'সময় ও কার্য' : 'Time & Work';
    case 'time_work_pipes':
      return isBn ? 'নল ও চৌবাচ্চা' : 'Pipes & Efficiency';
    case 'speed_convert':
      return isBn ? 'গতি রূপান্তর' : 'Speed Conversion';
    case 'train_boat':
      return isBn ? 'ট্রেন ও নৌকা' : 'Train & Boat';
    case 'ns_divisibility':
      return isBn ? 'বিভাজ্যতা' : 'Divisibility';
    case 'ns_unit_digit':
      return isBn ? 'এককের অঙ্ক' : 'Unit Digit';
    case 'ns_lcm_hcf_rem':
      return isBn ? 'ল.সা.গু / ভাগশেষ' : 'LCM, HCF & Rem';
    case 'simp_bodmas':
      return isBn ? 'সরলীকরণ (BODMAS)' : 'BODMAS';
    case 'simp_roots':
      return isBn ? 'বর্গমূল ও ঘনমূল' : 'Roots & Powers';
    case 'simp_fractions_indices':
      return isBn ? 'ভগ্নাংশ ও সূচক' : 'Fractions & Indices';
    case 'alg_reciprocal':
      return isBn ? 'বীজগণিত সূত্র' : 'Algebra Identity';
    case 'alg_linear_age':
      return isBn ? 'সমীকরণ ও বয়স' : 'Equations & Age';
    case 'mens_2d_3d':
      return isBn ? 'পরিমিতি ও জ্যামিতি' : 'Mensuration';
    case 'mix_partnership':
      return isBn ? 'মিশ্রণ ও অংশীদারি' : 'Mixture & Partner';
  }
}

function buildFormattedChoices(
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
  }
): { choices: QuickMathChoice[]; answerLabelEn: string; answerLabelBn: string } {
  const prefixEn = opts?.prefixEn ?? '';
  const prefixBn = opts?.prefixBn ?? prefixEn;
  const suffixEn = opts?.suffixEn ?? '';
  const suffixBn = opts?.suffixBn ?? suffixEn;
  const allowZero = opts?.allowZero ?? false;
  const maxVal = opts?.maxVal;

  const isValid = (v: number): boolean =>
    (allowZero ? v >= 0 : v > 0) && (maxVal === undefined || v <= maxVal);

  const set = new Set<number>([answer]);
  for (const d of rng.shuffle(deltas)) {
    if (set.size >= 4) break;
    const cand = answer + d;
    if (cand !== answer && isValid(cand)) {
      set.add(cand);
    }
  }

  let step = 1;
  while (set.size < 4 && step < 200) {
    const up = answer + step;
    if (!set.has(up) && isValid(up)) set.add(up);
    if (set.size < 4) {
      const down = answer - step;
      if (!set.has(down) && isValid(down)) set.add(down);
    }
    step += 1;
  }

  const ordered = rng.shuffle(Array.from(set));
  const formatEn = (v: number) => `${prefixEn}${v}${suffixEn}`;
  const formatBn = (v: number) => `${prefixBn}${toBn(v)}${suffixBn}`;

  return {
    choices: ordered.map((v) => ({
      value: v,
      labelEn: formatEn(v),
      labelBn: formatBn(v),
    })),
    answerLabelEn: formatEn(answer),
    answerLabelBn: formatBn(answer),
  };
}

function pickNonRepeatingTemplate(
  rng: SeededRandom,
  recentHistory: QuickMathTemplateId[]
): QuickMathTemplateId {
  const lastTemplate = recentHistory.length > 0 ? recentHistory[recentHistory.length - 1] : null;
  const recentSet = new Set(recentHistory.slice(-RECENT_HISTORY_WINDOW));

  const freshPool = ALL_TEMPLATES.filter((t) => !recentSet.has(t));
  if (freshPool.length > 0) {
    return rng.pick(freshPool);
  }

  const nonAdjacent = ALL_TEMPLATES.filter((t) => t !== lastTemplate);
  return rng.pick(nonAdjacent.length > 0 ? nonAdjacent : [...ALL_TEMPLATES]);
}

function generateMathQuestion(
  seed: string,
  level: number,
  id: number,
  recentHistory: QuickMathTemplateId[]
): MathQuestion {
  const rng = new SeededRandom(`${seed}:qmath24:${id}`);
  const templateId = pickNonRepeatingTemplate(rng, recentHistory);
  const hard = level >= 5;

  switch (templateId) {
    /* 1. Percentage increase / decrease */
    case 'pct_change': {
      const isInc = rng.next() < 0.55;
      const pct = rng.pick([10, 15, 20, 25, 30, 40]);
      const base = rng.int(2, hard ? 16 : 9) * 50;
      const ans = isInc ? base + (base * pct) / 100 : base - (base * pct) / 100;
      const built = buildFormattedChoices(rng, ans, [-50, -25, -20, 20, 25, 50, 75], {
        prefixEn: '₹',
      });
      return {
        id,
        templateId,
        promptEn: `₹${base} ${isInc ? 'increased' : 'decreased'} by ${pct}% = ?`,
        promptBn: `₹${toBn(base)} এর ${toBn(pct)}% ${isInc ? 'বৃদ্ধি' : 'হ্রাস'} = ?`,
        answer: ans,
        ...built,
      };
    }

    /* 2. Successive Discounts */
    case 'pct_successive': {
      const pairs: [number, number][] = [
        [10, 20],
        [20, 25],
        [10, 30],
        [20, 15],
        [30, 20],
        [10, 10],
        [20, 20],
        [40, 10],
      ];
      const [d1, d2] = rng.pick(pairs);
      const ans = d1 + d2 - (d1 * d2) / 100;
      const built = buildFormattedChoices(rng, ans, [-4, -3, -2, 2, 3, 4, 5], {
        suffixEn: '%',
      });
      return {
        id,
        templateId,
        promptEn: `Successive discounts ${d1}% & ${d2}% = ?`,
        promptBn: `পরপর ${toBn(d1)}% ও ${toBn(d2)}% ছাড় = ?`,
        answer: ans,
        ...built,
      };
    }

    /* 3. Profit & Loss */
    case 'profit_loss': {
      const pct = rng.pick([10, 15, 20, 25, 30]);
      const cp = rng.int(2, hard ? 14 : 8) * 50;
      const isProfit = rng.next() < 0.65;
      const sp = isProfit ? cp + (cp * pct) / 100 : cp - (cp * pct) / 100;
      if (rng.next() < 0.5) {
        const built = buildFormattedChoices(rng, pct, [-5, -4, -2, 2, 4, 5, 8], {
          suffixEn: '%',
        });
        return {
          id,
          templateId,
          promptEn: `CP ₹${cp}, SP ₹${sp} → ${isProfit ? 'Profit' : 'Loss'} %?`,
          promptBn: `ক্রয় ₹${toBn(cp)}, বিক্রয় ₹${toBn(sp)} → ${isProfit ? 'লাভ' : 'ক্ষতি'} %?`,
          answer: pct,
          ...built,
        };
      } else {
        const built = buildFormattedChoices(rng, sp, [-60, -40, -20, 20, 40, 60, 80], {
          prefixEn: '₹',
        });
        return {
          id,
          templateId,
          promptEn: `CP ₹${cp}, ${pct}% ${isProfit ? 'Profit' : 'Loss'} → SP?`,
          promptBn: `ক্রয় ₹${toBn(cp)}, ${toBn(pct)}% ${isProfit ? 'লাভ' : 'ক্ষতি'} → বিক্রয়?`,
          answer: sp,
          ...built,
        };
      }
    }

    /* 4. Marked Price & Discount */
    case 'marked_price': {
      if (hard && rng.next() < 0.55) {
        const pairs: [number, number][] = [
          [20, 10],
          [25, 12],
          [30, 10],
          [40, 20],
          [50, 20],
          [60, 25],
        ];
        const [m, d] = rng.pick(pairs);
        const ans = m - d - (m * d) / 100;
        const built = buildFormattedChoices(rng, ans, [-4, -3, -2, 2, 3, 4, 6], {
          suffixEn: '%',
        });
        return {
          id,
          templateId,
          promptEn: `Markup +${m}%, Disc ${d}% → Profit %?`,
          promptBn: `দাম +${toBn(m)}%, ছাড় ${toBn(d)}% → লাভ %?`,
          answer: ans,
          ...built,
        };
      } else {
        const mp = rng.pick([200, 300, 400, 500, 600, 800, 1000]);
        const d = rng.pick([10, 15, 20, 25, 30]);
        const sp = mp - (mp * d) / 100;
        const built = buildFormattedChoices(rng, sp, [-60, -40, -20, 20, 40, 60], {
          prefixEn: '₹',
        });
        return {
          id,
          templateId,
          promptEn: `Marked ₹${mp}, ${d}% discount → SP?`,
          promptBn: `ধার্য ₹${toBn(mp)}, ${toBn(d)}% ছাড় → বিক্রয়?`,
          answer: sp,
          ...built,
        };
      }
    }

    /* 5. Simple Interest */
    case 'simple_interest': {
      const p = rng.pick([500, 1000, 1500, 2000, 2500, 3000, 4000]);
      const r = rng.pick([4, 5, 6, 8, 10]);
      const t = rng.int(2, 4);
      const si = (p * r * t) / 100;
      const built = buildFormattedChoices(rng, si, [-80, -40, -20, 20, 40, 60, 100], {
        prefixEn: '₹',
      });
      return {
        id,
        templateId,
        promptEn: `SI on ₹${p} at ${r}% for ${t} yrs = ?`,
        promptBn: `₹${toBn(p)}-এর ${toBn(r)}% হারে ${toBn(t)} বছরের সরল সুদ?`,
        answer: si,
        ...built,
      };
    }

    /* 6. Compound Interest / 2-Year CI − SI Difference */
    case 'compound_diff': {
      const r = rng.pick([5, 10, 20]);
      const p = r === 5 ? rng.pick([4000, 8000]) : rng.pick([1000, 2000, 3000, 5000]);
      if (rng.next() < 0.55) {
        const diff = (p * r * r) / 10000;
        const built = buildFormattedChoices(rng, diff, [-20, -10, -5, 5, 10, 15, 25], {
          prefixEn: '₹',
        });
        return {
          id,
          templateId,
          promptEn: `2yr (CI − SI): ₹${p} at ${r}% = ?`,
          promptBn: `২ বছরে (CI − SI): ₹${toBn(p)}, ${toBn(r)}% = ?`,
          answer: diff,
          ...built,
        };
      } else {
        const eff = 2 * r + (r * r) / 100;
        const ci = Math.round((p * eff) / 100);
        const built = buildFormattedChoices(rng, ci, [-60, -40, -20, 20, 40, 60, 80], {
          prefixEn: '₹',
        });
        return {
          id,
          templateId,
          promptEn: `2yr CI on ₹${p} at ${r}% p.a. = ?`,
          promptBn: `₹${toBn(p)}-এর ${toBn(r)}% হারে ২ বছরের চক্রবৃদ্ধি সুদ?`,
          answer: ci,
          ...built,
        };
      }
    }

    /* 7. Ratio Division */
    case 'ratio_divide': {
      const pairs: [number, number][] = [
        [2, 3],
        [3, 5],
        [2, 5],
        [3, 4],
        [4, 5],
        [3, 7],
      ];
      const [a, b] = rng.pick(pairs);
      const unit = rng.int(4, hard ? 20 : 12) * 10;
      const total = (a + b) * unit;
      const askDiff = hard && rng.next() < 0.45;
      const ans = askDiff ? (b - a) * unit : b * unit;
      const built = buildFormattedChoices(rng, ans, [-60, -40, -20, 20, 40, 60], {
        prefixEn: '₹',
      });
      return {
        id,
        templateId,
        promptEn: askDiff
          ? `₹${total} in ${a}:${b} → Difference?`
          : `₹${total} in ${a}:${b} → Larger share?`,
        promptBn: askDiff
          ? `₹${toBn(total)} (${toBn(a)}:${toBn(b)}) → পার্থক্য?`
          : `₹${toBn(total)} (${toBn(a)}:${toBn(b)}) → বড় ভাগ?`,
        answer: ans,
        ...built,
      };
    }

    /* 8. Income-Expense Savings or Coin Ratio */
    case 'ratio_income_coins': {
      if (rng.next() < 0.5) {
        // Equal savings income-expense shortcut
        const setups: [number, number, number][] = [
          [5, 4, 1],
          [4, 3, 1],
          [6, 5, 1],
          [5, 4, 2],
          [7, 5, 2],
        ];
        const [iA, iB, gap] = rng.pick(setups);
        const unit = rng.pick([1000, 1500, 2000, 3000]);
        const save = gap * unit;
        const incA = iA * unit;
        const built = buildFormattedChoices(rng, incA, [-3000, -2000, -1000, 1000, 2000, 3000], {
          prefixEn: '₹',
        });
        return {
          id,
          templateId,
          promptEn: `Inc ${iA}:${iB}, Exp ${iA - gap}:${iB - gap}, Save ₹${save} → A?`,
          promptBn: `আয় ${toBn(iA)}:${toBn(iB)}, ব্যয় ${toBn(iA - gap)}:${toBn(iB - gap)}, সঞ্চয় ₹${toBn(save)} → A?`,
          answer: incA,
          ...built,
        };
      } else {
        // Bag of ₹1 & 50p coins
        const r1 = rng.pick([2, 3, 4]);
        const r50 = rng.pick([2, 4, 6]);
        const mult = rng.int(4, 12);
        const totalRs = (r1 + r50 * 0.5) * mult;
        const coins50 = r50 * mult;
        const built = buildFormattedChoices(rng, coins50, [-12, -8, -4, 4, 8, 12]);
        return {
          id,
          templateId,
          promptEn: `₹1 : 50p coins = ${r1}:${r50}, Total ₹${totalRs} → 50p?`,
          promptBn: `১টাকা : ৫০প = ${toBn(r1)}:${toBn(r50)}, মোট ₹${toBn(totalRs)} → ৫০প?`,
          answer: coins50,
          ...built,
        };
      }
    }

    /* 9. Average of Consecutive Numbers */
    case 'avg_consecutive': {
      const count = rng.pick([5, 7]);
      const isEven = rng.next() < 0.5;
      const step = isEven ? 2 : 1;
      let mid = rng.int(12, 40);
      if (isEven && mid % 2 !== 0) mid += 1;
      const askMax = rng.next() < 0.6;
      const span = ((count - 1) / 2) * step;
      const ans = askMax ? mid + span : mid - span;
      const built = buildFormattedChoices(rng, ans, [-4, -3, -2, -1, 1, 2, 3, 4]);
      return {
        id,
        templateId,
        promptEn: `Avg of ${count} consec. ${isEven ? 'even' : 'int'} = ${mid} → ${askMax ? 'Max' : 'Min'}?`,
        promptBn: `${toBn(count)}টি ক্রমিক ${isEven ? 'জোড়' : ''} সংখ্যার গড় ${toBn(mid)} → ${askMax ? 'বড়' : 'ছোট'}?`,
        answer: ans,
        ...built,
      };
    }

    /* 10. Average — Age Replacement / Cricket Runs */
    case 'avg_age_runs': {
      if (rng.next() < 0.5) {
        const n = rng.pick([5, 6, 8, 10]);
        const inc = rng.pick([1, 2, 3]);
        const oldAge = rng.int(16, 30);
        const newAge = oldAge + n * inc;
        const built = buildFormattedChoices(rng, newAge, [-6, -4, -2, 2, 4, 6], {
          suffixEn: ' yr',
          suffixBn: ' ব',
        });
        return {
          id,
          templateId,
          promptEn: `${n} avg +${inc}yr replacing ${oldAge}yr → New?`,
          promptBn: `${toBn(n)} জনের গড় +${toBn(inc)}ব (${toBn(oldAge)}ব বদলে) → নতুন?`,
          answer: newAge,
          ...built,
        };
      } else {
        const inn = rng.pick([4, 5, 9, 10]);
        const avg = rng.int(20, 42);
        const inc = rng.pick([2, 3, 4]);
        const needed = avg + (inn + 1) * inc;
        const built = buildFormattedChoices(rng, needed, [-10, -6, -4, 4, 6, 10]);
        return {
          id,
          templateId,
          promptEn: `Avg ${avg} (${inn} inn) → Score for +${inc} avg?`,
          promptBn: `${toBn(inn)} ইনিংসে গড় ${toBn(avg)} → +${toBn(inc)} বাড়াতে রান?`,
          answer: needed,
          ...built,
        };
      }
    }

    /* 11. Time & Work (A + B Together) */
    case 'time_work_ab': {
      const pairs: [number, number, number][] = [
        [6, 12, 4],
        [10, 15, 6],
        [12, 24, 8],
        [15, 30, 10],
        [20, 30, 12],
        [12, 36, 9],
        [18, 36, 12],
        [24, 40, 15],
      ];
      const [a, b, both] = rng.pick(pairs);
      const built = buildFormattedChoices(rng, both, [-3, -2, -1, 1, 2, 3, 4], {
        suffixEn: ' d',
        suffixBn: ' দিন',
      });
      return {
        id,
        templateId,
        promptEn: `A = ${a}d, B = ${b}d → Together (A+B)?`,
        promptBn: `A = ${toBn(a)} দিন, B = ${toBn(b)} দিন → একসাথে?`,
        answer: both,
        ...built,
      };
    }

    /* 12. Pipes & Cisterns / Efficiency Ratio */
    case 'time_work_pipes': {
      const pairs: [number, number, number][] = [
        [6, 12, 12],
        [8, 12, 24],
        [10, 15, 30],
        [10, 20, 20],
        [4, 6, 12],
        [6, 10, 15],
      ];
      const [f, e, net] = rng.pick(pairs);
      const built = buildFormattedChoices(rng, net, [-6, -4, -2, 2, 4, 6, 8], {
        suffixEn: ' h',
        suffixBn: ' ঘ',
      });
      return {
        id,
        templateId,
        promptEn: `Pipe fills ${f}h, empties ${e}h → Full in?`,
        promptBn: `নল ভরে ${toBn(f)}ঘ, খালি ${toBn(e)}ঘ → পূর্ণ হবে?`,
        answer: net,
        ...built,
      };
    }

    /* 13. Speed Conversion km/h ↔ m/s */
    case 'speed_convert': {
      const kmh = rng.pick([18, 36, 54, 72, 90, 108, 126, 144]);
      const ms = (kmh * 5) / 18;
      if (rng.next() < 0.55) {
        const built = buildFormattedChoices(rng, ms, [-6, -5, -3, 3, 5, 6, 10], {
          suffixEn: ' m/s',
          suffixBn: ' মি/সে',
        });
        return {
          id,
          templateId,
          promptEn: `${kmh} km/h = ? m/s`,
          promptBn: `${toBn(kmh)} কিমি/ঘণ্টা = ? মি/সে`,
          answer: ms,
          ...built,
        };
      } else {
        const built = buildFormattedChoices(rng, kmh, [-18, -12, -9, 9, 12, 18], {
          suffixEn: ' km/h',
          suffixBn: ' কিমি/ঘ',
        });
        return {
          id,
          templateId,
          promptEn: `${ms} m/s = ? km/h`,
          promptBn: `${toBn(ms)} মি/সে = ? কিমি/ঘণ্টা`,
          answer: kmh,
          ...built,
        };
      }
    }

    /* 14. Train Crossing Pole / Boat & Stream */
    case 'train_boat': {
      if (rng.next() < 0.5) {
        const boat = rng.int(8, 16);
        const stream = rng.int(2, 5);
        const down = boat + stream;
        const up = boat - stream;
        const askBoat = rng.next() < 0.55;
        const ans = askBoat ? boat : stream;
        const built = buildFormattedChoices(rng, ans, [-3, -2, -1, 1, 2, 3, 4], {
          suffixEn: ' km/h',
          suffixBn: ' কিমি/ঘ',
        });
        return {
          id,
          templateId,
          promptEn: `Down ${down}, Up ${up} km/h → ${askBoat ? 'Boat' : 'Stream'}?`,
          promptBn: `অনুকূলে ${toBn(down)}, প্রতিকূলে ${toBn(up)} → ${askBoat ? 'নৌকা' : 'স্রোত'}?`,
          answer: ans,
          ...built,
        };
      } else {
        const kmh = rng.pick([36, 54, 72, 90]);
        const ms = (kmh * 5) / 18;
        const sec = rng.int(5, 14);
        const len = ms * sec;
        const built = buildFormattedChoices(rng, sec, [-4, -3, -2, 2, 3, 4, 5], {
          suffixEn: ' s',
          suffixBn: ' সে',
        });
        return {
          id,
          templateId,
          promptEn: `${len}m train @ ${kmh} km/h → Pole time?`,
          promptBn: `${toBn(len)}মি ট্রেন, ${toBn(kmh)} কিমি/ঘ → খুঁটি পার?`,
          answer: sec,
          ...built,
        };
      }
    }

    /* 15. Number System — Divisibility by 9 */
    case 'ns_divisibility': {
      const d1 = rng.int(1, 8);
      const d2 = rng.int(1, 9);
      const d3 = rng.int(1, 9);
      const sum = d1 + d2 + d3;
      const missing = (9 - (sum % 9)) % 9;
      const built = buildFormattedChoices(rng, missing, [-3, -2, -1, 1, 2, 3, 4], {
        allowZero: true,
        maxVal: 9,
      });
      return {
        id,
        templateId,
        promptEn: `${d1}*${d2}${d3} divisible by 9 → * = ?`,
        promptBn: `${toBn(d1)}*${toBn(d2)}${toBn(d3)} সংখ্যা ৯ দ্বারা বিভাজ্য → * = ?`,
        answer: missing,
        ...built,
      };
    }

    /* 16. Number System — Unit Digit of Powers */
    case 'ns_unit_digit': {
      const base = rng.pick([2, 3, 4, 7, 8, 9]);
      const exp = rng.int(9, 45);
      const rem = exp % 4;
      const eff = rem === 0 ? 4 : rem;
      const ans = Math.pow(base, eff) % 10;
      const built = buildFormattedChoices(rng, ans, [-4, -3, -2, -1, 1, 2, 3, 4], {
        allowZero: false,
        maxVal: 9,
      });
      return {
        id,
        templateId,
        promptEn: `Unit digit of ${base}^${exp} = ?`,
        promptBn: `${toBn(base)}^${toBn(exp)}-এর এককের অঙ্ক = ?`,
        answer: ans,
        ...built,
      };
    }

    /* 17. Number System — Remainder / LCM × HCF */
    case 'ns_lcm_hcf_rem': {
      if (rng.next() < 0.5) {
        const divs: [number, number][] = [
          [36, 9],
          [45, 9],
          [56, 7],
          [64, 8],
          [72, 12],
          [96, 12],
        ];
        const [d1, d2] = rng.pick(divs);
        const r1 = rng.int(d2 + 2, d1 - 2);
        const ans = r1 % d2;
        const built = buildFormattedChoices(rng, ans, [-3, -2, -1, 1, 2, 3, 4], {
          allowZero: true,
          maxVal: d2 - 1,
        });
        return {
          id,
          templateId,
          promptEn: `÷${d1} leaves rem ${r1} → ÷${d2} rem?`,
          promptBn: `${toBn(d1)} ভাগে শেষ ${toBn(r1)} → ${toBn(d2)} ভাগে শেষ?`,
          answer: ans,
          ...built,
        };
      } else {
        const coprimes: [number, number][] = [
          [2, 3],
          [3, 4],
          [3, 5],
          [4, 5],
          [2, 5],
        ];
        const [r1, r2] = rng.pick(coprimes);
        const hcf = rng.int(2, 8);
        const n1 = r1 * hcf;
        const n2 = r2 * hcf;
        const lcmVal = r1 * r2 * hcf;
        const built = buildFormattedChoices(rng, n2, [-8, -6, -4, 4, 6, 8]);
        return {
          id,
          templateId,
          promptEn: `HCF ${hcf}, LCM ${lcmVal}, 1st=${n1} → 2nd?`,
          promptBn: `গ.সা.গু ${toBn(hcf)}, ল.সা.গু ${toBn(lcmVal)}, ১ম=${toBn(n1)} → ২য়?`,
          answer: n2,
          ...built,
        };
      }
    }

    /* 18. Simplification — BODMAS */
    case 'simp_bodmas': {
      const div = rng.int(3, 9);
      const q = rng.int(3, 12);
      const m1 = rng.int(3, 9);
      const m2 = rng.int(2, 8);
      const sub = rng.int(2, Math.min(15, q + m1 * m2 - 2));
      const ans = q + m1 * m2 - sub;
      const expr = `${div * q} ÷ ${div} + ${m1} × ${m2} − ${sub}`;
      const built = buildFormattedChoices(rng, ans, [-10, -6, -4, -2, 2, 4, 6, 10]);
      return {
        id,
        templateId,
        promptEn: `${expr} = ?`,
        promptBn: `${toBn(expr)} = ?`,
        answer: ans,
        ...built,
      };
    }

    /* 19. Square Roots & Cube Roots */
    case 'simp_roots': {
      const a = rng.int(6, 16);
      const b = rng.int(2, 7);
      const add = rng.next() < 0.65;
      const ans = add ? a + b : a - b;
      const expr = `√${a * a} ${add ? '+' : '−'} ∛${b * b * b}`;
      const built = buildFormattedChoices(rng, ans, [-5, -3, -2, -1, 1, 2, 3, 5]);
      return {
        id,
        templateId,
        promptEn: `${expr} = ?`,
        promptBn: `${toBn(expr)} = ?`,
        answer: ans,
        ...built,
      };
    }

    /* 20. Fractions & Indices */
    case 'simp_fractions_indices': {
      if (rng.next() < 0.5) {
        const base = rng.pick([2, 3, 5, 7]);
        const m = rng.int(4, 10);
        const n = rng.int(3, 8);
        const p = rng.int(2, m + n - 2);
        const ans = m + n - p;
        const built = buildFormattedChoices(rng, ans, [-3, -2, -1, 1, 2, 3, 4]);
        return {
          id,
          templateId,
          promptEn: `${base}^${m} × ${base}^${n} ÷ ${base}^${p} = ${base}^?`,
          promptBn: `${toBn(base)}^${toBn(m)} × ${toBn(base)}^${toBn(n)} ÷ ${toBn(base)}^${toBn(p)} = ${toBn(base)}^?`,
          answer: ans,
          ...built,
        };
      } else {
        const d1 = rng.pick([3, 4, 5, 6]);
        const n1 = rng.int(1, d1 - 1);
        const k1 = rng.int(3, 12);
        const d2 = rng.pick([2, 3, 4, 5]);
        const k2 = rng.int(3, 10);
        const ans = n1 * k1 + k2;
        const built = buildFormattedChoices(rng, ans, [-8, -5, -3, 3, 5, 8]);
        return {
          id,
          templateId,
          promptEn: `(${n1}/${d1}) of ${d1 * k1} + (1/${d2}) of ${d2 * k2} = ?`,
          promptBn: `${toBn(d1 * k1)}-এর ${toBn(n1)}/${toBn(d1)} + ${toBn(d2 * k2)}-এর ১/${toBn(d2)} = ?`,
          answer: ans,
          ...built,
        };
      }
    }

    /* 21. Algebra — x + 1/x Identity */
    case 'alg_reciprocal': {
      const isPlus = rng.next() < 0.6;
      const k = rng.int(3, 11);
      const ans = isPlus ? k * k - 2 : k * k + 2;
      const built = buildFormattedChoices(rng, ans, [-6, -4, -2, 2, 4, 6]);
      return {
        id,
        templateId,
        promptEn: `x ${isPlus ? '+' : '−'} 1/x = ${k} → x² + 1/x² = ?`,
        promptBn: `x ${isPlus ? '+' : '−'} ১/x = ${toBn(k)} → x² + ১/x² = ?`,
        answer: ans,
        ...built,
      };
    }

    /* 22. Algebra — Linear Equation & Age */
    case 'alg_linear_age': {
      if (rng.next() < 0.5) {
        const x = rng.int(3, 15);
        const a = rng.int(2, 7);
        const b = rng.int(3, 18);
        const rhs = a * x + b;
        const built = buildFormattedChoices(rng, x, [-4, -3, -2, -1, 1, 2, 3, 4]);
        return {
          id,
          templateId,
          promptEn: `${a}x + ${b} = ${rhs} → x = ?`,
          promptBn: `${toBn(a)}x + ${toBn(b)} = ${toBn(rhs)} → x = ?`,
          answer: x,
          ...built,
        };
      } else {
        const a = rng.pick([2, 3, 4]);
        const b = rng.pick([3, 5, 7]);
        const u = rng.int(4, 10);
        const sum = (a + b) * u;
        const ageA = a * u;
        const built = buildFormattedChoices(rng, ageA, [-8, -6, -4, 4, 6, 8], {
          suffixEn: ' yr',
          suffixBn: ' ব',
        });
        return {
          id,
          templateId,
          promptEn: `Age A:B = ${a}:${b}, Sum = ${sum} → A?`,
          promptBn: `বয়স A:B = ${toBn(a)}:${toBn(b)}, যোগফল ${toBn(sum)} → A?`,
          answer: ageA,
          ...built,
        };
      }
    }

    /* 23. Mensuration & Geometry (2D & 3D) */
    case 'mens_2d_3d': {
      const kind = rng.int(0, 3);
      if (kind === 0) {
        const r = rng.pick([7, 14]);
        const askArea = rng.next() < 0.55;
        const ans = askArea ? (22 * r * r) / 7 : (2 * 22 * r) / 7;
        const built = buildFormattedChoices(
          rng,
          ans,
          askArea ? [-44, -22, 22, 44, 66] : [-14, -8, 8, 14, 22],
          askArea
            ? { suffixEn: ' cm²', suffixBn: ' সেমি²' }
            : { suffixEn: ' cm', suffixBn: ' সেমি' }
        );
        return {
          id,
          templateId,
          promptEn: `Circle r = ${r} cm → ${askArea ? 'Area' : 'Circumf.'}?`,
          promptBn: `বৃত্ত r = ${toBn(r)} সেমি → ${askArea ? 'ক্ষেত্রফল' : 'পরিধি'}?`,
          answer: ans,
          ...built,
        };
      } else if (kind === 1) {
        const triples: [number, number, number][] = [
          [3, 4, 5],
          [6, 8, 10],
          [5, 12, 13],
          [8, 15, 17],
          [9, 12, 15],
        ];
        const [w, l, d] = rng.pick(triples);
        const built = buildFormattedChoices(rng, d, [-4, -3, -2, 2, 3, 4, 5], {
          suffixEn: ' cm',
          suffixBn: ' সেমি',
        });
        return {
          id,
          templateId,
          promptEn: `Rect ${l}×${w} cm → Diagonal?`,
          promptBn: `আয়তক্ষেত্র ${toBn(l)}×${toBn(w)} সেমি → কর্ণ?`,
          answer: d,
          ...built,
        };
      } else if (kind === 2) {
        const b = rng.int(4, 14) * 2;
        const h = rng.int(5, 14);
        const area = (b * h) / 2;
        const built = buildFormattedChoices(rng, area, [-16, -10, -6, 6, 10, 16], {
          suffixEn: ' cm²',
          suffixBn: ' সেমি²',
        });
        return {
          id,
          templateId,
          promptEn: `Triangle b=${b}, h=${h} → Area?`,
          promptBn: `ত্রিভুজ ভূমি=${toBn(b)}, উচ্চতা=${toBn(h)} → ক্ষেত্রফল?`,
          answer: area,
          ...built,
        };
      } else {
        const a = rng.int(3, 8);
        const askVol = rng.next() < 0.55;
        const ans = askVol ? a * a * a : 6 * a * a;
        const built = buildFormattedChoices(
          rng,
          ans,
          [-24, -12, -6, 6, 12, 24],
          askVol
            ? { suffixEn: ' cm³', suffixBn: ' সেমি³' }
            : { suffixEn: ' cm²', suffixBn: ' সেমি²' }
        );
        return {
          id,
          templateId,
          promptEn: `Cube edge = ${a} cm → ${askVol ? 'Volume' : 'TSA'}?`,
          promptBn: `ঘনক বাহু = ${toBn(a)} সেমি → ${askVol ? 'আয়তন' : 'সমগ্রতল'}?`,
          answer: ans,
          ...built,
        };
      }
    }

    /* 24. Mixture & Partnership */
    case 'mix_partnership': {
      if (rng.next() < 0.5) {
        const patterns: [number, number, number][] = [
          [3, 1, 2],
          [4, 1, 3],
          [5, 1, 3],
          [3, 2, 3],
        ];
        const [m, w1, w2] = rng.pick(patterns);
        const u = rng.int(3, 9);
        const totalL = (m + w1) * u;
        const addW = (w2 - w1) * u;
        const built = buildFormattedChoices(rng, addW, [-6, -4, -2, 2, 4, 6, 8], {
          suffixEn: ' L',
          suffixBn: ' লি',
        });
        return {
          id,
          templateId,
          promptEn: `${totalL}L Mix (M:W=${m}:${w1}) → +Water for ${m}:${w2}?`,
          promptBn: `${toBn(totalL)}লি (দুধ:জল=${toBn(m)}:${toBn(w1)}) → ${toBn(m)}:${toBn(w2)} করতে জল?`,
          answer: addW,
          ...built,
        };
      } else {
        const setups: [number, number, number, number, number, number][] = [
          [4, 6, 6, 3, 4, 3],
          [5, 6, 6, 4, 5, 4],
          [3, 8, 4, 4, 3, 2],
          [6, 5, 5, 4, 3, 2],
          [4, 9, 6, 4, 3, 2],
        ];
        const [c1, t1, c2, t2, r1, r2] = rng.pick(setups);
        const u = rng.pick([100, 200, 300, 400, 500]);
        const profit = (r1 + r2) * u;
        const shareA = r1 * u;
        const built = buildFormattedChoices(rng, shareA, [-300, -200, -100, 100, 200, 300], {
          prefixEn: '₹',
        });
        return {
          id,
          templateId,
          promptEn: `A:₹${c1}k×${t1}m, B:₹${c2}k×${t2}m, Profit ₹${profit} → A?`,
          promptBn: `A:₹${toBn(c1)}k×${toBn(t1)}মাস, B:₹${toBn(c2)}k×${toBn(t2)}মাস, লাভ ₹${toBn(profit)} → A?`,
          answer: shareA,
          ...built,
        };
      }
    }
  }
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
  const recentTemplatesRef = useRef<QuickMathTemplateId[]>([]);

  const [question, setQuestion] = useState<MathQuestion>(() => {
    const first = generateMathQuestion(seed, level, 1, []);
    recentTemplatesRef.current = [first.templateId];
    return first;
  });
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
    (choice: QuickMathChoice) => {
      if (paused || lockedRef.current) return;
      lockedRef.current = true;

      const reactionMs = Math.max(
        110,
        Math.round(performance.now() - shownAtRef.current - pausedDurationRef.current)
      );
      const isCorrect = choice.value === question.answer;

      setFeedback({ value: choice.value, ok: isCorrect });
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

      const speedBonus = isCorrect ? Math.max(0, Math.round((3500 - reactionMs) / 35)) : 0;
      onRecordAction({
        correct: isCorrect,
        basePoints: isCorrect ? 95 + level * 18 + speedBonus : 0,
        reactionMs: isCorrect ? reactionMs : undefined,
        levelDelta,
        popupLabel: isCorrect
          ? popupLabel
          : isBn
            ? `সঠিক উত্তর: ${question.answerLabelBn}`
            : `Answer: ${question.answerLabelEn}`,
      });

      const nextLevel = Math.max(1, level + levelDelta);
      window.setTimeout(() => {
        questionCounterRef.current += 1;
        const nextQ = generateMathQuestion(
          seed,
          nextLevel,
          questionCounterRef.current,
          recentTemplatesRef.current
        );
        recentTemplatesRef.current = [
          ...recentTemplatesRef.current.slice(-(RECENT_HISTORY_WINDOW - 1)),
          nextQ.templateId,
        ];
        setQuestion(nextQ);
        setFeedback(null);
        setShakeStage(false);
        shownAtRef.current = performance.now();
        pausedDurationRef.current = 0;
        lockedRef.current = false;
      }, isCorrect ? 145 : 320);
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

  const activePrompt = isBn ? question.promptBn : question.promptEn;
  const promptSizeClass =
    activePrompt.length >= 34
      ? 'text-lg sm:text-2xl leading-snug'
      : activePrompt.length >= 22
        ? 'text-xl sm:text-3xl leading-snug'
        : 'text-2xl sm:text-4xl';

  return (
    <div className="flex w-full max-w-lg flex-col items-center justify-center px-2">
      <div className="mb-3 flex w-full items-center justify-between gap-2 text-xs sm:text-sm">
        <span className="font-medium text-slate-200">
          {isBn ? 'যত দ্রুত সম্ভব সমাধান করুন' : 'Solve as fast as you can'}
        </span>
        <span className="truncate font-medium text-amber-300/90">
          {getTemplateLabel(question.templateId, lang)}
        </span>
      </div>

      {/* Equation / Problem Display */}
      <div
        className={`flex min-h-[11rem] w-full items-center justify-center rounded-2xl border border-slate-800/90 bg-[#0D1422] px-4 py-4 sm:min-h-[13rem] sm:px-6 ${
          shakeStage ? 'animate-lumen-shake border-rose-500/50' : ''
        }`}
      >
        <div
          key={question.id}
          className={`font-mono-tabular animate-lumen-pop select-none text-center font-bold tracking-tight text-slate-50 ${promptSizeClass}`}
        >
          {activePrompt}
        </div>
      </div>

      {/* 4 Multiple Choice Buttons */}
      <div className="mt-5 grid w-full grid-cols-2 gap-3 sm:gap-4">
        {question.choices.map((choice, idx) => {
          const isPicked = feedback?.value === choice.value;
          const isTrueAnswer = feedback && !feedback.ok && choice.value === question.answer;
          const displayLabel = isBn ? choice.labelBn : choice.labelEn;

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
              key={`${question.id}-${choice.value}`}
              type="button"
              disabled={paused}
              onClick={() => handleSelect(choice)}
              className={`flex min-h-[66px] items-center justify-between rounded-xl border px-4 py-3.5 transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 sm:min-h-[76px] sm:px-5 ${stateClasses}`}
            >
              <span className="font-mono-tabular text-xl font-bold sm:text-2xl">
                {displayLabel}
              </span>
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
