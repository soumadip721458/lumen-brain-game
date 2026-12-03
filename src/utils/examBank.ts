import { ExamStats, Language } from '../types/game';
import { SeededRandom, generateSeedCode } from './rng';
import {
  ANTI_CHEAT_BOUNDS,
  clampDecimal,
  clampInt,
  computeIntegritySeal,
  sanitizeDisplayText,
  verifyIntegritySeal,
} from './security';

export type ExamTargetId = 'all' | 'ssc-gd' | 'agniveer-gd' | 'kp' | 'wbp';
export type ExamSubjectId = 'all' | 'gk' | 'math' | 'reasoning' | 'science';
export type CoreSubjectId = Exclude<ExamSubjectId, 'all'>;
export type ExamModeId = 'sprint' | 'mock';
export type ExamDifficulty = 'basic' | 'moderate' | 'hard';

export const SEEN_EXAM_QUESTIONS_KEY = 'lumen_seen_exam_questions';
export const PEER_EXAM_ROOM_PREFIX = 'lumen-exam-1v1-';
export const EXAM_BATTLE_QUESTION_COUNT = 10;
export const EXAM_BATTLE_DURATION_SECONDS = 180; // 3 minutes rapid 1v1 exam duel

export interface ExamTargetDef {
  id: ExamTargetId;
  shortCode: string;
  labelEn: string;
  labelBn: string;
  taglineEn: string;
  taglineBn: string;
  accentClass: string;
}

export interface ExamSubjectDef {
  id: ExamSubjectId;
  labelEn: string;
  labelBn: string;
  shortEn: string;
  shortBn: string;
  accentClass: string;
}

export interface ExamQuestion {
  id: string;
  subject: CoreSubjectId;
  difficulty: ExamDifficulty;
  exams: Exclude<ExamTargetId, 'all'>[];
  questionEn: string;
  questionBn: string;
  optionsEn: [string, string, string, string];
  optionsBn: [string, string, string, string];
  correctIndex: number;
  explanationEn: string;
  explanationBn: string;
}

export interface ExamChallengePayload {
  examId: ExamTargetId;
  subjectId: ExamSubjectId;
  mode: ExamModeId;
  negativeMarking: boolean;
  seed: string;
  challengerName: string;
  targetScore: number;
  targetAccuracy: number;
}

export interface ExamBattleSeedPayload {
  examId: ExamTargetId;
  subjectId: ExamSubjectId;
  examLevel: number;
  seed: string;
  challengerName: string;
  challengerScore: number;
  challengerCorrect: number;
  challengerAccuracy: number;
  challengerSpeedBonus: number;
  challengerTimeSec: number;
}

export interface ExamBattleSnapshot {
  name: string;
  score: number;
  correctCount: number;
  wrongCount: number;
  answeredCount: number;
  accuracy: number;
  speedBonus: number;
  timeTakenSec: number;
  finished: boolean;
}

export type ExamBattlePeerMessage =
  | {
      type: 'EXAM_HELLO';
      name: string;
    }
  | {
      type: 'EXAM_START';
      seed: string;
      examId: ExamTargetId;
      subjectId: ExamSubjectId;
      examLevel: number;
      hostName: string;
    }
  | {
      type: 'EXAM_SCORE_UPDATE';
      score: number;
      correctCount: number;
      wrongCount: number;
      answeredCount: number;
      accuracy: number;
      speedBonus: number;
    }
  | {
      type: 'EXAM_FINISH';
      score: number;
      correctCount: number;
      wrongCount: number;
      answeredCount: number;
      accuracy: number;
      speedBonus: number;
      timeTakenSec: number;
    }
  | {
      type: 'EXAM_REMATCH_REQUEST';
    }
  | {
      type: 'EXAM_REMATCH_ACCEPT';
      seed: string;
    };

export interface ExamLevelInfo {
  level: number;
  difficulty: ExamDifficulty;
  tierLabelEn: string;
  tierLabelBn: string;
  tierAccentClass: string;
  tierBorderClass: string;
  progressPct: number;
  pointsIntoLevel: number;
  pointsForNextLevel: number;
}

export const EXAM_TARGETS: ExamTargetDef[] = [
  {
    id: 'all',
    shortCode: 'al',
    labelEn: 'All Exams (Mixed Mock)',
    labelBn: 'সব পরীক্ষা (মিক্সড মক)',
    taglineEn: 'Balanced SSC GD, Agniveer, KP & WBP',
    taglineBn: 'SSC GD, অগ্নিবীর, KP ও WBP সমন্বিত সেট',
    accentClass: 'text-cyan-300',
  },
  {
    id: 'ssc-gd',
    shortCode: 'sg',
    labelEn: 'SSC GD Constable',
    labelBn: 'এসএসসি জিডি কনস্টেবল',
    taglineEn: 'GK, Arithmetic, Reasoning & Science',
    taglineBn: 'সাধারণ জ্ঞান, পাটিগণিত ও রিজনিং',
    accentClass: 'text-amber-300',
  },
  {
    id: 'agniveer-gd',
    shortCode: 'ag',
    labelEn: 'Indian Army Agniveer GD',
    labelBn: 'ভারতীয় সেনা অগ্নিবীর জিডি',
    taglineEn: 'High-weightage General Science & Defence GK',
    taglineBn: 'সাধারণ বিজ্ঞান ও প্রতিরক্ষা জিকে ফোকাস',
    accentClass: 'text-emerald-300',
  },
  {
    id: 'kp',
    shortCode: 'kp',
    labelEn: 'Kolkata Police (KP)',
    labelBn: 'কলকাতা পুলিশ (KP)',
    taglineEn: 'WB & Kolkata GK, Math Shortcuts & Logic',
    taglineBn: 'কলকাতা ও পশ্চিমবঙ্গ জিকে, গণিত ও রিজনিং',
    accentClass: 'text-sky-300',
  },
  {
    id: 'wbp',
    shortCode: 'wb',
    labelEn: 'West Bengal Police (WBP)',
    labelBn: 'পশ্চিমবঙ্গ পুলিশ (WBP)',
    taglineEn: 'WBP Constable Prelims & Mains Pattern',
    taglineBn: 'WBP কনস্টেবল প্রিলিমস ও মেইনস প্যাটার্ন',
    accentClass: 'text-violet-300',
  },
];

export const EXAM_SUBJECTS: ExamSubjectDef[] = [
  {
    id: 'all',
    labelEn: 'All 4 Subjects (Balanced)',
    labelBn: 'সব ৪টি বিষয় (সমন্বিত)',
    shortEn: 'All Subjects',
    shortBn: 'সব বিষয়',
    accentClass: 'text-cyan-300',
  },
  {
    id: 'gk',
    labelEn: 'General Knowledge & India/WB Current Affairs',
    labelBn: 'সাধারণ জ্ঞান ও ভারত/পশ্চিমবঙ্গ কারেন্ট অ্যাফেয়ার্স',
    shortEn: 'GK & Current Affairs',
    shortBn: 'সাধারণ জ্ঞান',
    accentClass: 'text-amber-300',
  },
  {
    id: 'math',
    labelEn: 'Elementary Mathematics & Arithmetic Shortcuts',
    labelBn: 'প্রাথমিক গণিত ও পাটিগণিত শর্টকাট',
    shortEn: 'Mathematics',
    shortBn: 'গণিত',
    accentClass: 'text-cyan-300',
  },
  {
    id: 'reasoning',
    labelEn: 'General Intelligence & Reasoning',
    labelBn: 'সাধারণ বুদ্ধিমত্তা ও রিজনিং',
    shortEn: 'Reasoning',
    shortBn: 'রিজনিং',
    accentClass: 'text-violet-300',
  },
  {
    id: 'science',
    labelEn: 'General Science (Agniveer Special)',
    labelBn: 'সাধারণ বিজ্ঞান (অগ্নিবীর স্পেশাল)',
    shortEn: 'General Science',
    shortBn: 'সাধারণ বিজ্ঞান',
    accentClass: 'text-emerald-300',
  },
];

export const EXAM_MODE_CONFIG: Record<
  ExamModeId,
  {
    questionCount: number;
    durationSeconds: number;
    marksPerCorrect: number;
    negativePenalty: number;
    defaultNegativeMarking: boolean;
  }
> = {
  sprint: {
    questionCount: 10,
    durationSeconds: 300, // 5 minutes
    marksPerCorrect: 2,
    negativePenalty: 0.25,
    defaultNegativeMarking: false,
  },
  mock: {
    questionCount: 20,
    durationSeconds: 900, // 15 minutes
    marksPerCorrect: 2,
    negativePenalty: 0.25,
    defaultNegativeMarking: true,
  },
};

export function getExamTargetDef(id: ExamTargetId): ExamTargetDef {
  return EXAM_TARGETS.find((e) => e.id === id) ?? EXAM_TARGETS[0];
}

export function getExamSubjectDef(id: ExamSubjectId): ExamSubjectDef {
  return EXAM_SUBJECTS.find((s) => s.id === id) ?? EXAM_SUBJECTS[0];
}

/* ============================================================================
 * EXAM LEVEL PROGRESSION (BASIC: Lv 1-3, MODERATE: Lv 4-7, HARD: Lv 8+)
 * ============================================================================ */

export function getDifficultyForExamLevel(level: number): ExamDifficulty {
  if (level >= 8) return 'hard';
  if (level >= 4) return 'moderate';
  return 'basic';
}

export function computeExamLevelInfo(stats: ExamStats): ExamLevelInfo {
  const totalPoints =
    Math.max(0, stats.testsCompleted) * 45 + Math.max(0, stats.totalCorrect) * 10;

  let level = 1;
  let remaining = totalPoints;
  const reqFor = (lv: number) => 95 + (lv - 1) * 35;

  while (remaining >= reqFor(level) && level < 50) {
    remaining -= reqFor(level);
    level += 1;
  }

  const pointsForNextLevel = reqFor(level);
  const progressPct = Math.max(
    0,
    Math.min(100, Math.round((remaining / pointsForNextLevel) * 100))
  );
  const difficulty = getDifficultyForExamLevel(level);

  if (difficulty === 'hard') {
    return {
      level,
      difficulty,
      tierLabelEn: 'Hard',
      tierLabelBn: 'কঠিন',
      tierAccentClass: 'text-rose-300',
      tierBorderClass: 'border-rose-400/45 bg-rose-500/10',
      progressPct,
      pointsIntoLevel: remaining,
      pointsForNextLevel,
    };
  }

  if (difficulty === 'moderate') {
    return {
      level,
      difficulty,
      tierLabelEn: 'Moderate',
      tierLabelBn: 'মাঝারি',
      tierAccentClass: 'text-amber-300',
      tierBorderClass: 'border-amber-400/45 bg-amber-500/10',
      progressPct,
      pointsIntoLevel: remaining,
      pointsForNextLevel,
    };
  }

  return {
    level,
    difficulty,
    tierLabelEn: 'Basic',
    tierLabelBn: 'বেসিক',
    tierAccentClass: 'text-emerald-300',
    tierBorderClass: 'border-emerald-400/45 bg-emerald-500/10',
    progressPct,
    pointsIntoLevel: remaining,
    pointsForNextLevel,
  };
}

/* ============================================================================
 * ZERO-REPETITION TRACKER (localStorage: lumen_seen_exam_questions)
 * ============================================================================ */

export function hashQuestionSignature(input: string): string {
  const normalized = input.trim().toLowerCase().replace(/\s+/g, ' ');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < normalized.length; i++) {
    h ^= normalized.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function getQuestionSignature(
  q: Pick<ExamQuestion, 'id' | 'subject' | 'questionEn'>
): string {
  if (!q.id.startsWith('proc-')) return q.id;
  return q.id.includes('-h-') ? q.id : `proc-${q.subject}-h-${hashQuestionSignature(q.questionEn)}`;
}

export function getSeenExamQuestionIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(SEEN_EXAM_QUESTIONS_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((id): id is string => typeof id === 'string'));
    }
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      Array.isArray((parsed as { seenIds?: unknown }).seenIds)
    ) {
      return new Set(
        ((parsed as { seenIds: unknown[] }).seenIds).filter(
          (id): id is string => typeof id === 'string'
        )
      );
    }
    return new Set();
  } catch {
    return new Set();
  }
}

function saveSeenExamQuestionIds(ids: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    // Keep all curated static IDs plus the latest 500 procedural question hashes
    const staticIds: string[] = [];
    const procIds: string[] = [];
    for (const id of ids) {
      if (id.startsWith('proc-')) {
        procIds.push(id);
      } else {
        staticIds.push(id);
      }
    }
    const trimmed = [...staticIds, ...procIds.slice(-500)];
    window.localStorage.setItem(SEEN_EXAM_QUESTIONS_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota / private browsing errors
  }
}

export function markExamQuestionsSeen(questionIds: string[]): void {
  const validIds = questionIds.filter((id) => typeof id === 'string' && id.trim().length > 0);
  if (validIds.length === 0) return;
  const current = getSeenExamQuestionIds();
  let changed = false;
  for (const id of validIds) {
    if (!current.has(id)) {
      current.add(id);
      changed = true;
    }
  }
  if (changed) {
    saveSeenExamQuestionIds(current);
  }
}

export function getCategoryCoverageStats(
  examId: ExamTargetId,
  subjectId: ExamSubjectId
): { totalCurated: number; seenCount: number; unseenCount: number; completionPct: number } {
  const pool = CURATED_QUESTIONS.filter((q) => {
    const subOk = subjectId === 'all' || q.subject === subjectId;
    const examOk = examId === 'all' || q.exams.includes(examId);
    return subOk && examOk;
  });
  const seen = getSeenExamQuestionIds();
  const seenCount = pool.filter((q) => seen.has(q.id)).length;
  const totalCurated = pool.length;
  const completionPct =
    totalCurated > 0 ? Math.round((seenCount / totalCurated) * 100) : 0;
  return {
    totalCurated,
    seenCount,
    unseenCount: Math.max(0, totalCurated - seenCount),
    completionPct,
  };
}

/* ============================================================================
 * CURATED BILINGUAL COMPETITIVE EXAM QUESTION BANK (BASIC / MODERATE / HARD)
 * ============================================================================ */

const CURATED_QUESTIONS: ExamQuestion[] = [
  // -------------------- GENERAL KNOWLEDGE & INDIA/WB CURRENT AFFAIRS --------------------
  {
    id: 'gk-01',
    subject: 'gk',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Which Article of the Indian Constitution abolishes "Untouchability"?',
    questionBn: 'ভারতীয় সংবিধানের কোন অনুচ্ছেদে "অস্পৃশ্যতা" বিলোপ করা হয়েছে?',
    optionsEn: ['Article 15', 'Article 17', 'Article 19', 'Article 21'],
    optionsBn: ['অনুচ্ছেদ ১৫', 'অনুচ্ছেদ ১৭', 'অনুচ্ছেদ ১৯', 'অনুচ্ছেদ ২১'],
    correctIndex: 1,
    explanationEn:
      'Article 17 under Fundamental Rights (Part III) abolishes untouchability and forbids its practice in any form.',
    explanationBn:
      'মৌলিক অধিকারের (অংশ ৩) অন্তর্গত অনুচ্ছেদ ১৭ অস্পৃশ্যতা বিলোপ করে এবং যেকোনো রূপে এর অনুশীলন নিষিদ্ধ করে।',
  },
  {
    id: 'gk-02',
    subject: 'gk',
    difficulty: 'basic',
    exams: ['kp', 'wbp', 'ssc-gd'],
    questionEn: 'In which year was the historic Battle of Plassey fought in Bengal?',
    questionBn: 'বাংলার ঐতিহাসিক পলাশীর যুদ্ধ কত সালে সংঘটিত হয়েছিল?',
    optionsEn: ['1757', '1764', '1857', '1707'],
    optionsBn: ['১৭৫৭ সালে', '১৭৬৪ সালে', '১৮৫৭ সালে', '১৭০৭ সালে'],
    correctIndex: 0,
    explanationEn:
      'The Battle of Plassey took place on 23 June 1757 between Nawab Siraj-ud-Daulah and the British East India Company led by Robert Clive.',
    explanationBn:
      '২৩ জুন ১৭৫৭ সালে নবাব সিরাজ-উদ-দৌলা এবং রবার্ট ক্লাইভের নেতৃত্বাধীন ব্রিটিশ ইস্ট ইন্ডিয়া কোম্পানির মধ্যে পলাশীর যুদ্ধ হয়।',
  },
  {
    id: 'gk-03',
    subject: 'gk',
    difficulty: 'basic',
    exams: ['kp', 'wbp'],
    questionEn: 'Which river is historically known as the "Sorrow of Bengal"?',
    questionBn: 'কোন নদীকে ঐতিহাসিকভাবে "বাংলার দুঃখ" (Sorrow of Bengal) বলা হয়?',
    optionsEn: ['Teesta', 'Damodar', 'Hooghly', 'Rupnarayan'],
    optionsBn: ['তিস্তা', 'দামোদর', 'হুগলি', 'রূপনারায়ণ'],
    correctIndex: 1,
    explanationEn:
      'The Damodar River was known as the Sorrow of Bengal because of its devastating annual floods prior to the Damodar Valley Corporation (DVC) dams.',
    explanationBn:
      'দামোদর ভ্যালি কর্পোরেশন (DVC) বাঁধ নির্মাণের আগে ভয়াবহ বন্যার কারণে দামোদর নদীকে "বাংলার দুঃখ" বলা হতো।',
  },
  {
    id: 'gk-04',
    subject: 'gk',
    difficulty: 'basic',
    exams: ['kp', 'wbp', 'ssc-gd'],
    questionEn: 'Which is the oldest High Court in India, established in 1862?',
    questionBn: '১৮৬২ সালে প্রতিষ্ঠিত ভারতের প্রাচীনতম হাইকোর্ট কোনটি?',
    optionsEn: ['Bombay High Court', 'Madras High Court', 'Calcutta High Court', 'Allahabad High Court'],
    optionsBn: ['বোম্বে হাইকোর্ট', 'মাদ্রাজ হাইকোর্ট', 'কলকাতা হাইকোর্ট', 'এলাহাবাদ হাইকোর্ট'],
    correctIndex: 2,
    explanationEn:
      'Calcutta High Court was formally opened on 1 July 1862 under the Indian High Courts Act 1861, making it the oldest High Court in India.',
    explanationBn:
      'ইন্ডিয়ান হাইকোর্ট অ্যাক্ট ১৮৬১ অনুযায়ী ১ জুলাই ১৮৬২ সালে কলকাতা হাইকোর্ট প্রতিষ্ঠিত হয়, যা ভারতের প্রাচীনতম হাইকোর্ট।',
  },
  {
    id: 'gk-05',
    subject: 'gk',
    difficulty: 'basic',
    exams: ['ssc-gd', 'agniveer-gd', 'kp', 'wbp'],
    questionEn: 'What is the name of the landing site of India’s Chandrayaan-3 lunar lander Vikram?',
    questionBn: 'ভারতের চন্দ্রযান-৩ এর ল্যান্ডার বিক্রমের অবতরণ স্থলের নাম কী রাখা হয়েছে?',
    optionsEn: ['Tiranga Point', 'Shiv Shakti Point', 'Jawahar Point', 'Bharat Point'],
    optionsBn: ['তিরঙ্গা পয়েন্ট', 'শিব শক্তি পয়েন্ট', 'জওহর পয়েন্ট', 'ভারত পয়েন্ট'],
    correctIndex: 1,
    explanationEn:
      'Chandrayaan-3 soft-landed near the lunar south pole on 23 August 2023 (National Space Day), and the spot was named "Shiv Shakti Point".',
    explanationBn:
      '২৩ আগস্ট ২০২৩ (জাতীয় মহাকাশ দিবস) চন্দ্রযান-৩ চাঁদের দক্ষিণ মেরুর কাছে অবতরণ করে এবং সেই স্থানটির নাম রাখা হয় "শিব শক্তি পয়েন্ট"।',
  },
  {
    id: 'gk-06',
    subject: 'gk',
    difficulty: 'basic',
    exams: ['agniveer-gd', 'ssc-gd', 'kp', 'wbp'],
    questionEn: 'Where is the headquarters of the Eastern Command of the Indian Army located?',
    questionBn: 'ভারতীয় সেনাবাহিনীর ইস্টার্ন কমান্ডের (Eastern Command) সদর দপ্তর কোথায় অবস্থিত?',
    optionsEn: ['Guwahati', 'Kolkata (Fort William)', 'Shillong', 'Lucknow'],
    optionsBn: ['গুয়াহাটি', 'কলকাতা (ফোর্ট উইলিয়াম)', 'শিলং', 'লখনউ'],
    correctIndex: 1,
    explanationEn:
      'The Indian Army’s Eastern Command is headquartered at Fort William in Kolkata, West Bengal.',
    explanationBn:
      'ভারতীয় সেনাবাহিনীর ইস্টার্ন কমান্ডের সদর দপ্তর পশ্চিমবঙ্গের কলকাতায় ফোর্ট উইলিয়ামে অবস্থিত।',
  },
  {
    id: 'gk-07',
    subject: 'gk',
    difficulty: 'moderate',
    exams: ['kp', 'wbp', 'ssc-gd'],
    questionEn: 'Through which of the following districts of West Bengal does the Tropic of Cancer pass?',
    questionBn: 'পশ্চিমবঙ্গের নিচের কোন জেলার উপর দিয়ে কর্কটক্রান্তি রেখা অতিক্রম করেছে?',
    optionsEn: ['Darjeeling', 'Nadia', 'South 24 Parganas', 'Cooch Behar'],
    optionsBn: ['দার্জিলিং', 'নদিয়া', 'দক্ষিণ ২৪ পরগনা', 'কোচবিহার'],
    correctIndex: 1,
    explanationEn:
      'In West Bengal, the Tropic of Cancer (23.5° N) passes through Purulia, Bankura, Paschim Bardhaman, Purba Bardhaman, and Nadia (Krishnanagar).',
    explanationBn:
      'পশ্চিমবঙ্গে কর্কটক্রান্তি রেখা (২৩.৫° উত্তর) পুরুলিয়া, বাঁকুড়া, পশ্চিম বর্ধমান, পূর্ব বর্ধমান ও নদিয়া (কৃষ্ণনগর) জেলার উপর দিয়ে গেছে।',
  },
  {
    id: 'gk-08',
    subject: 'gk',
    difficulty: 'basic',
    exams: ['ssc-gd', 'agniveer-gd', 'kp', 'wbp'],
    questionEn: 'Who was the Chairman of the Drafting Committee of the Indian Constitution?',
    questionBn: 'ভারতীয় সংবিধানের খসড়া কমিটির (Drafting Committee) সভাপতি কে ছিলেন?',
    optionsEn: ['Dr. Rajendra Prasad', 'Dr. B. R. Ambedkar', 'Jawaharlal Nehru', 'Sardar Vallabhbhai Patel'],
    optionsBn: ['ড. রাজেন্দ্র প্রসাদ', 'ড. বি. আর. আম্বেদকর', 'জওহরলাল নেহরু', 'সর্দার বল্লভভাই প্যাটেল'],
    correctIndex: 1,
    explanationEn:
      'Dr. B. R. Ambedkar chaired the 7-member Drafting Committee constituted on 29 August 1947, while Dr. Rajendra Prasad was President of the Constituent Assembly.',
    explanationBn:
      '২৯ আগস্ট ১৯৪৭ গঠিত ৭ সদস্যের খসড়া কমিটির সভাপতি ছিলেন ড. বি. আর. আম্বেদকর, আর গণপরিষদের সভাপতি ছিলেন ড. রাজেন্দ্র প্রসাদ।',
  },
  {
    id: 'gk-09',
    subject: 'gk',
    difficulty: 'basic',
    exams: ['agniveer-gd', 'ssc-gd'],
    questionEn: 'Which is India’s highest peacetime gallantry award?',
    questionBn: 'ভারতের সর্বোচ্চ শান্তিকালীন বীরত্ব পুরস্কার কোনটি?',
    optionsEn: ['Param Vir Chakra', 'Ashoka Chakra', 'Maha Vir Chakra', 'Shaurya Chakra'],
    optionsBn: ['পরমবীর চক্র', 'অশোক চক্র', 'মহাবীর চক্র', 'শৌর্য চক্র'],
    correctIndex: 1,
    explanationEn:
      'Ashoka Chakra is the highest peacetime gallantry award, whereas Param Vir Chakra is the highest wartime gallantry award.',
    explanationBn:
      'অশোক চক্র হলো ভারতের সর্বোচ্চ শান্তিকালীন বীরত্ব পুরস্কার, আর পরমবীর চক্র হলো যুদ্ধকালীন সর্বোচ্চ বীরত্ব পুরস্কার।',
  },
  {
    id: 'gk-10',
    subject: 'gk',
    difficulty: 'basic',
    exams: ['kp', 'wbp', 'ssc-gd'],
    questionEn: 'What is the highest mountain peak in West Bengal?',
    questionBn: 'পশ্চিমবঙ্গের সর্বোচ্চ পর্বতশৃঙ্গ কোনটি?',
    optionsEn: ['Tiger Hill', 'Sandakphu', 'Falut', 'Gorgaburu'],
    optionsBn: ['টাইগার হিল', 'সান্দাকফু', 'ফালুট', 'গোর্গাবুরু'],
    correctIndex: 1,
    explanationEn:
      'Sandakphu (3,636 m) on the Singalila Ridge in Darjeeling district is the highest peak in West Bengal.',
    explanationBn:
      'দার্জিলিং জেলার সিঙ্গালিলা পর্বতশ্রেণির সান্দাকফু (৩,৬৩৬ মিটার) পশ্চিমবঙ্গের সর্বোচ্চ শৃঙ্গ।',
  },
  {
    id: 'gk-11',
    subject: 'gk',
    difficulty: 'basic',
    exams: ['ssc-gd', 'agniveer-gd', 'kp', 'wbp'],
    questionEn: 'Which National Park in Assam is world-famous for the One-Horned Rhinoceros?',
    questionBn: 'আসামের কোন জাতীয় উদ্যান একশৃঙ্গ গণ্ডারের জন্য বিশ্ববিখ্যাত?',
    optionsEn: ['Jim Corbett', 'Kaziranga', 'Sundarbans', 'Gir'],
    optionsBn: ['জিম করবেট', 'কাজিরাঙা', 'সুন্দরবন', 'গির'],
    correctIndex: 1,
    explanationEn:
      'Kaziranga National Park (a UNESCO World Heritage Site in Assam) hosts the world’s largest population of Great Indian One-Horned Rhinoceros.',
    explanationBn:
      'আসামের কাজিরাঙা জাতীয় উদ্যান (ইউনেস্কো ওয়ার্ল্ড হেরিটেজ সাইট) বিশ্বের সর্বাধিক একশৃঙ্গ গণ্ডারের আবাসস্থল।',
  },
  {
    id: 'gk-12',
    subject: 'gk',
    difficulty: 'moderate',
    exams: ['kp', 'wbp', 'ssc-gd'],
    questionEn: 'Who founded the "Forward Bloc" political party in 1939?',
    questionBn: '১৯৩৯ সালে "ফরওয়ার্ড ব্লক" (Forward Bloc) রাজনৈতিক দল কে প্রতিষ্ঠা করেন?',
    optionsEn: ['Chittaranjan Das', 'Subhas Chandra Bose', 'Surya Sen', 'Rash Behari Bose'],
    optionsBn: ['চিত্তরঞ্জন দাশ', 'সুভাষচন্দ্র বসু', 'সূর্য সেন', 'রাসবিহারী বসু'],
    correctIndex: 1,
    explanationEn:
      'Netaji Subhas Chandra Bose formed the All India Forward Bloc on 3 May 1939 after resigning as INC President at Tripuri.',
    explanationBn:
      'ত্রিপুরী অধিবেশনের পর কংগ্রেস সভাপতির পদ ত্যাগ করে নেতাজি সুভাষচন্দ্র বসু ৩ মে ১৯৩৯ সালে ফরওয়ার্ড ব্লক প্রতিষ্ঠা করেন।',
  },
  {
    id: 'gk-13',
    subject: 'gk',
    difficulty: 'basic',
    exams: ['ssc-gd', 'agniveer-gd', 'kp', 'wbp'],
    questionEn: 'What is the name of India’s first solar observatory mission launched by ISRO?',
    questionBn: 'ইসরো (ISRO) কর্তৃক উৎক্ষেপিত ভারতের প্রথম সৌর অভিযানের নাম কী?',
    optionsEn: ['Gaganyaan', 'Aditya-L1', 'Surya-X', 'Mangalyaan-2'],
    optionsBn: ['গগনযান', 'আদিত্য-L1', 'সূর্য-X', 'মঙ্গলযান-২'],
    correctIndex: 1,
    explanationEn:
      'Aditya-L1 was launched on 2 September 2023 to study the Sun from the Sun-Earth Lagrange Point L1 (about 1.5 million km from Earth).',
    explanationBn:
      'সূর্যকে পর্যবেক্ষণের জন্য ২ সেপ্টেম্বর ২০২৩ সালে আদিত্য-L1 উৎক্ষেপণ করা হয়, যা পৃথিবী থেকে প্রায় ১৫ লক্ষ কিমি দূরে L1 বিন্দুতে অবস্থান করছে।',
  },
  {
    id: 'gk-14',
    subject: 'gk',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'Which Constitutional Amendment lowered the voting age in India from 21 to 18 years?',
    questionBn: 'কোন সংবিধান সংশোধনীর মাধ্যমে ভারতে ভোটদানের বয়স ২১ থেকে কমিয়ে ১৮ বছর করা হয়?',
    optionsEn: ['42nd Amendment', '44th Amendment', '61st Amendment', '73rd Amendment'],
    optionsBn: ['৪২তম সংশোধনী', '৪৪তম সংশোধনী', '৬১তম সংশোধনী', '৭৩তম সংশোধনী'],
    correctIndex: 2,
    explanationEn:
      'The 61st Constitutional Amendment Act (1988) amended Article 326 to lower the voting age from 21 to 18 years.',
    explanationBn:
      '৬১তম সংবিধান সংশোধনী আইন (১৯৮৮) দ্বারা অনুচ্ছেদ ৩২৬ সংশোধন করে ভোটদানের ন্যূনতম বয়স ২১ থেকে ১৮ বছর করা হয়।',
  },
  {
    id: 'gk-15',
    subject: 'gk',
    difficulty: 'moderate',
    exams: ['kp', 'wbp'],
    questionEn: 'In which year was the Kolkata Police force formally established by an Act?',
    questionBn: 'কোন সালের আইনের মাধ্যমে কলকাতা পুলিশ (Kolkata Police) আনুষ্ঠানিকভাবে প্রতিষ্ঠিত হয়?',
    optionsEn: ['1856', '1866', '1885', '1911'],
    optionsBn: ['১৮৫৬ সালে', '১৮৬৬ সালে', '১৮৮৫ সালে', '১৯১১ সালে'],
    correctIndex: 0,
    explanationEn:
      'The Calcutta Police Act of 1856 formally established Kolkata Police as a separate Commissionerate force under the Commissioner of Police.',
    explanationBn:
      '১৮৫৬ সালের ক্যালকাটা পুলিশ অ্যাক্টের মাধ্যমে কমিশনার অব পুলিশের অধীনে কলকাতা পুলিশ আনুষ্ঠানিকভাবে প্রতিষ্ঠিত হয়।',
  },
  {
    id: 'gk-16',
    subject: 'gk',
    difficulty: 'basic',
    exams: ['ssc-gd', 'agniveer-gd', 'wbp'],
    questionEn: 'Who is the Supreme Commander of the Indian Armed Forces?',
    questionBn: 'ভারতের সশস্ত্র বাহিনীর সর্বাধিনায়ক (Supreme Commander) কে?',
    optionsEn: ['Prime Minister', 'Defence Minister', 'President of India', 'Chief of Defence Staff'],
    optionsBn: ['প্রধানমন্ত্রী', 'প্রতিরক্ষা মন্ত্রী', 'ভারতের রাষ্ট্রপতি', 'চিফ অব ডিফেন্স স্টাফ'],
    correctIndex: 2,
    explanationEn:
      'Under Article 53(2) of the Indian Constitution, the President of India is the Supreme Commander of the Defence Forces.',
    explanationBn:
      'ভারতীয় সংবিধানের ৫৩(২) অনুচ্ছেদ অনুযায়ী ভারতের রাষ্ট্রপতি তিন সশস্ত্র বাহিনীর সর্বাধিনায়ক।',
  },
  {
    id: 'gk-17',
    subject: 'gk',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'Which classical dance form originated in Kerala?',
    questionBn: 'নিচের কোন ধ্রুপদী নৃত্যশৈলী কেরালা রাজ্যে উৎপত্তি লাভ করেছে?',
    optionsEn: ['Kuchipudi', 'Kathakali', 'Bharatanatyam', 'Odissi'],
    optionsBn: ['কুচিপুড়ি', 'কথাকলি', 'ভরতনাট্যম', 'ওডিসি'],
    correctIndex: 1,
    explanationEn:
      'Kathakali and Mohiniyattam belong to Kerala; Kuchipudi is from Andhra Pradesh, Bharatanatyam from Tamil Nadu, and Odissi from Odisha.',
    explanationBn:
      'কথাকলি ও মোহিনীঅট্টম কেরালার নৃত্য; কুচিপুড়ি অন্ধ্রপ্রদেশের, ভরতনাট্যম তামিলনাড়ুর এবং ওডিসি ওড়িশার।',
  },
  {
    id: 'gk-18',
    subject: 'gk',
    difficulty: 'basic',
    exams: ['kp', 'wbp', 'ssc-gd'],
    questionEn: 'In which year did Rabindranath Tagore win the Nobel Prize in Literature for Gitanjali?',
    questionBn: 'গীতাঞ্জলি কাব্যগ্রন্থের জন্য রবীন্দ্রনাথ ঠাকুর কত সালে সাহিত্যে নোবেল পুরস্কার পান?',
    optionsEn: ['1911', '1913', '1919', '1921'],
    optionsBn: ['১৯১১ সালে', '১৯১৩ সালে', '১৯১৯ সালে', '১৯২১ সালে'],
    correctIndex: 1,
    explanationEn:
      'Rabindranath Tagore won the Nobel Prize in Literature in 1913, becoming the first non-European Nobel Laureate.',
    explanationBn:
      '১৯১৩ সালে রবীন্দ্রনাথ ঠাকুর সাহিত্যে নোবেল পুরস্কার পান এবং প্রথম অ-ইউরোপীয় হিসেবে এই সম্মান অর্জন করেন।',
  },
  {
    id: 'gk-19',
    subject: 'gk',
    difficulty: 'basic',
    exams: ['agniveer-gd', 'ssc-gd'],
    questionEn: 'On which date is Indian Army Day celebrated every year?',
    questionBn: 'প্রতি বছর কোন তারিখে "ভারতীয় সেনা দিবস" (Army Day) পালিত হয়?',
    optionsEn: ['15 January', '4 December', '8 October', '26 July'],
    optionsBn: ['১৫ জানুয়ারি', '৪ ডিসেম্বর', '৮ অক্টোবর', '২৬ জুলাই'],
    correctIndex: 0,
    explanationEn:
      'Army Day is observed on 15 January to commemorate Field Marshal K. M. Cariappa taking over as the first Indian Commander-in-Chief in 1949.',
    explanationBn:
      '১৯৪৯ সালের ১৫ জানুয়ারি ফিল্ড মার্শাল কে. এম. কারিয়াপ্পা প্রথম ভারতীয় সেনাপ্রধান হিসেবে দায়িত্ব নেওয়ার স্মরণে ১৫ জানুয়ারি সেনা দিবস পালিত হয়।',
  },
  {
    id: 'gk-20',
    subject: 'gk',
    difficulty: 'moderate',
    exams: ['kp', 'wbp', 'ssc-gd'],
    questionEn: 'What is the state animal of West Bengal?',
    questionBn: 'পশ্চিমবঙ্গের রাজ্য প্রাণী (State Animal) কোনটি?',
    optionsEn: ['Royal Bengal Tiger', 'Fishing Cat', 'Indian Elephant', 'Spotted Deer'],
    optionsBn: ['রয়্যাল বেঙ্গল টাইগার', 'মেছো বিড়াল (Fishing Cat)', 'ভারতীয় হাতি', 'চিত্রা হরিণ'],
    correctIndex: 1,
    explanationEn:
      'The Fishing Cat (Baghrol / মেছো বিড়াল) is the official state animal of West Bengal, while the Royal Bengal Tiger is India’s national animal.',
    explanationBn:
      'মেছো বিড়াল বা বাঘরোল হলো পশ্চিমবঙ্গের রাজ্য প্রাণী; আর রয়্যাল বেঙ্গল টাইগার হলো ভারতের জাতীয় পশু।',
  },
  {
    id: 'gk-21',
    subject: 'gk',
    difficulty: 'hard',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'Which Article empowers the President of India to declare a Financial Emergency?',
    questionBn: 'ভারতীয় সংবিধানের কোন অনুচ্ছেদে রাষ্ট্রপতিকে "আর্থিক জরুরি অবস্থা" ঘোষণার ক্ষমতা দেওয়া হয়েছে?',
    optionsEn: ['Article 352', 'Article 356', 'Article 360', 'Article 368'],
    optionsBn: ['অনুচ্ছেদ ৩৫২', 'অনুচ্ছেদ ৩৫৬', 'অনুচ্ছেদ ৩৬০', 'অনুচ্ছেদ ৩৬৮'],
    correctIndex: 2,
    explanationEn:
      'Article 360 deals with Financial Emergency (never declared in India so far). Art. 352 is National Emergency, Art. 356 is President’s Rule, and Art. 368 is Constitutional Amendment.',
    explanationBn:
      'অনুচ্ছেদ ৩৬০ আর্থিক জরুরি অবস্থার সাথে যুক্ত (ভারতে এখনো পর্যন্ত ঘোষিত হয়নি)। ৩৫২ জাতীয় জরুরি অবস্থা, ৩৫৬ রাষ্ট্রপতি শাসন এবং ৩৬৮ সংবিধান সংশোধন।',
  },
  {
    id: 'gk-22',
    subject: 'gk',
    difficulty: 'hard',
    exams: ['kp', 'wbp', 'ssc-gd'],
    questionEn: 'The famous "Buxa Tiger Reserve" is located in which district of West Bengal?',
    questionBn: 'বিখ্যাত "বক্সা ব্যাঘ্র প্রকল্প" (Buxa Tiger Reserve) পশ্চিমবঙ্গের কোন জেলায় অবস্থিত?',
    optionsEn: ['Jalpaiguri', 'Alipurduar', 'Cooch Behar', 'Darjeeling'],
    optionsBn: ['জলপাইগুড়ি', 'আলিপুরদুয়ার', 'কোচবিহার', 'দার্জিলিং'],
    correctIndex: 1,
    explanationEn:
      'Buxa Tiger Reserve is located in the Alipurduar district (formerly part of Jalpaiguri) of northern West Bengal near the Bhutan border.',
    explanationBn:
      'বক্সা ব্যাঘ্র প্রকল্প উত্তরবঙ্গের আলিপুরদুয়ার জেলায় (ভুটান সীমান্ত সংলগ্ন) অবস্থিত।',
  },
  {
    id: 'gk-23',
    subject: 'gk',
    difficulty: 'hard',
    exams: ['agniveer-gd', 'ssc-gd'],
    questionEn: 'Which joint military exercise is conducted between the Indian Army and the French Army?',
    questionBn: 'ভারতীয় সেনাবাহিনী ও ফরাসি সেনাবাহিনীর মধ্যে কোন যৌথ সামরিক মহড়া অনুষ্ঠিত হয়?',
    optionsEn: ['Yudh Abhyas', 'Shakti', 'Surya Kiran', 'Mitra Shakti'],
    optionsBn: ['যুদ্ধ অভ্যাস', 'শক্তি (Shakti)', 'সূর্য কিরণ', 'মিত্র শক্তি'],
    correctIndex: 1,
    explanationEn:
      'Exercise Shakti is between India and France. Yudh Abhyas is with USA, Surya Kiran with Nepal, and Mitra Shakti with Sri Lanka.',
    explanationBn:
      'শক্তি (Shakti) ভারত ও ফ্রান্সের যৌথ সেনা মহড়া। যুদ্ধ অভ্যাস আমেরিকা, সূর্য কিরণ নেপাল এবং মিত্র শক্তি শ্রীলঙ্কার সাথে।',
  },
  {
    id: 'gk-24',
    subject: 'gk',
    difficulty: 'hard',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'Under which Schedule of the Indian Constitution is the Anti-Defection Law included?',
    questionBn: 'ভারতীয় সংবিধানের কোন তফসিলে (Schedule) "দলত্যাগ বিরোধী আইন" অন্তর্ভুক্ত রয়েছে?',
    optionsEn: ['8th Schedule', '9th Schedule', '10th Schedule', '11th Schedule'],
    optionsBn: ['অষ্টম তফসিল', 'নবম তফসিল', 'দশম তফসিল', 'একাদশ তফসিল'],
    correctIndex: 2,
    explanationEn:
      'The 10th Schedule (added by the 52nd Amendment Act, 1985) contains the Anti-Defection Law. 8th = Languages, 11th = Panchayati Raj.',
    explanationBn:
      '৫২তম সংশোধনী (১৯৮৫) দ্বারা যুক্ত দশম তফসিলে দলত্যাগ বিরোধী আইন রয়েছে। অষ্টমে ভাষা এবং একাদশে পঞ্চায়েতি রাজ রয়েছে।',
  },
  {
    id: 'gk-25',
    subject: 'gk',
    difficulty: 'moderate',
    exams: ['kp', 'wbp'],
    questionEn: 'Who was the first Chief Minister of West Bengal after India’s Independence?',
    questionBn: 'স্বাধীনতার পর পশ্চিমবঙ্গের প্রথম মুখ্যমন্ত্রী কে ছিলেন?',
    optionsEn: ['Dr. Bidhan Chandra Roy', 'Prafulla Chandra Ghosh', 'Jyoti Basu', 'Ajoy Mukherjee'],
    optionsBn: ['ড. বিধানচন্দ্র রায়', 'প্রফুল্লচন্দ্র ঘোষ', 'জ্যোতি বসু', 'অজয় মুখোপাধ্যায়'],
    correctIndex: 1,
    explanationEn:
      'Dr. Prafulla Chandra Ghosh served as the first Chief Minister of West Bengal (1947–1948), followed by Dr. Bidhan Chandra Roy.',
    explanationBn:
      'ড. প্রফুল্লচন্দ্র ঘোষ ছিলেন স্বাধীন পশ্চিমবঙ্গের প্রথম মুখ্যমন্ত্রী (১৯৪৭–১৯৪৮); তাঁর পরে ড. বিধানচন্দ্র রায় মুখ্যমন্ত্রী হন।',
  },
  {
    id: 'gk-26',
    subject: 'gk',
    difficulty: 'hard',
    exams: ['ssc-gd', 'agniveer-gd', 'kp', 'wbp'],
    questionEn: 'Which river forms the world-famous "Jog Falls" (Gersoppa Falls) in Karnataka?',
    questionBn: 'কর্ণাটকের বিশ্ববিখ্যাত "যোগ জলপ্রপাত" (Jog Falls) কোন নদীর উপর অবস্থিত?',
    optionsEn: ['Kaveri', 'Sharavathi', 'Krishna', 'Tungabhadra'],
    optionsBn: ['কাবেরী', 'শরাবতী (Sharavathi)', 'কৃষ্ণা', 'তুঙ্গভদ্রা'],
    correctIndex: 1,
    explanationEn:
      'Jog Falls (253 m high), one of India’s tallest plunge waterfalls, is formed by the Sharavathi River in Shivamogga, Karnataka.',
    explanationBn:
      'ভারতের অন্যতম উচ্চতম জলপ্রপাত যোগ জলপ্রপাত (২৫৩ মিটার) কর্ণাটকের শরাবতী নদীর উপর গঠিত হয়েছে।',
  },

  // -------------------- GENERAL SCIENCE (BASIC / MODERATE / HARD) --------------------
  {
    id: 'sci-01',
    subject: 'science',
    difficulty: 'basic',
    exams: ['agniveer-gd', 'ssc-gd', 'kp', 'wbp'],
    questionEn: 'What is the SI unit of Electric Resistance?',
    questionBn: 'তড়িৎ রোধের (Electric Resistance) এসআই (SI) একক কী?',
    optionsEn: ['Volt', 'Ampere', 'Ohm', 'Watt'],
    optionsBn: ['ভোল্ট', 'অ্যাম্পিয়ার', 'ওহম (Ohm)', 'ওয়াট'],
    correctIndex: 2,
    explanationEn:
      'The SI unit of electrical resistance is Ohm (Ω). Volt is potential difference, Ampere is current, and Watt is power.',
    explanationBn:
      'তড়িৎ রোধের SI একক ওহম (Ω)। ভোল্ট বিভব প্রভেদের, অ্যাম্পিয়ার তড়িৎ প্রবাহের এবং ওয়াট ক্ষমতার একক।',
  },
  {
    id: 'sci-02',
    subject: 'science',
    difficulty: 'basic',
    exams: ['agniveer-gd', 'ssc-gd', 'kp', 'wbp'],
    questionEn: 'Deficiency of which vitamin causes Scurvy (bleeding gums)?',
    questionBn: 'কোন ভিটামিনের অভাবে স্কার্ভি (মাড়ি থেকে রক্ত পড়া) রোগ হয়?',
    optionsEn: ['Vitamin A', 'Vitamin B1', 'Vitamin C', 'Vitamin D'],
    optionsBn: ['ভিটামিন A', 'ভিটামিন B1', 'ভিটামিন C', 'ভিটামিন D'],
    correctIndex: 2,
    explanationEn:
      'Vitamin C (Ascorbic acid) deficiency causes Scurvy. Vitamin A causes Night Blindness, B1 causes Beriberi, and D causes Rickets.',
    explanationBn:
      'ভিটামিন C (অ্যাসকরবিক অ্যাসিড)-এর অভাবে স্কার্ভি হয়। ভিটামিন A-র অভাবে রাতকানা, B1-এ বেরিবেরি ও D-তে রিকেট হয়।',
  },
  {
    id: 'sci-03',
    subject: 'science',
    difficulty: 'basic',
    exams: ['agniveer-gd', 'ssc-gd', 'kp', 'wbp'],
    questionEn: 'Which cell organelle is known as the "Powerhouse of the Cell"?',
    questionBn: 'কোন কোষীয় অঙ্গাণুকে "কোষের শক্তিঘর" (Powerhouse of the Cell) বলা হয়?',
    optionsEn: ['Ribosome', 'Lysosome', 'Mitochondria', 'Golgi Body'],
    optionsBn: ['রাইবোজোম', 'লাইসোজোম', 'মাইটোকন্ড্রিয়া', 'গলগি বডি'],
    correctIndex: 2,
    explanationEn:
      'Mitochondria generate ATP energy via cellular respiration. Ribosomes make proteins and Lysosomes are called suicide bags.',
    explanationBn:
      'মাইটোকন্ড্রিয়া কোষীয় শ্বসনের মাধ্যমে ATP শক্তি উৎপন্ন করে। রাইবোজোম প্রোটিন তৈরি করে এবং লাইসোজোমকে আত্মঘাতী থলি বলা হয়।',
  },
  {
    id: 'sci-04',
    subject: 'science',
    difficulty: 'basic',
    exams: ['agniveer-gd', 'ssc-gd', 'kp', 'wbp'],
    questionEn: 'What is the chemical formula of Baking Soda (Sodium Bicarbonate)?',
    questionBn: 'বেকিং সোডা বা খাবার সোডার (সোডিয়াম বাইকার্বনেট) রাসায়নিক সংকেত কী?',
    optionsEn: ['Na₂CO₃', 'NaHCO₃', 'NaCl', 'CaOCl₂'],
    optionsBn: ['Na₂CO₃', 'NaHCO₃', 'NaCl', 'CaOCl₂'],
    correctIndex: 1,
    explanationEn:
      'Baking soda is Sodium Hydrogen Carbonate (NaHCO₃). Na₂CO₃ is washing soda, NaCl is common salt, and CaOCl₂ is bleaching powder.',
    explanationBn:
      'খাবার সোডা হলো সোডিয়াম বাইকার্বনেট (NaHCO₃)। Na₂CO₃ কাপড় কাচার সোডা, NaCl খাদ্য লবণ এবং CaOCl₂ ব্লিচিং পাউডার।',
  },
  {
    id: 'sci-05',
    subject: 'science',
    difficulty: 'basic',
    exams: ['agniveer-gd', 'ssc-gd', 'wbp'],
    questionEn: 'Which blood group is known as the "Universal Donor"?',
    questionBn: 'কোন রক্তের গ্রুপকে "সার্বজনীন দাতা" (Universal Donor) বলা হয়?',
    optionsEn: ['AB Positive', 'O Negative', 'A Positive', 'B Negative'],
    optionsBn: ['AB পজিটিভ', 'O নেগেটিভ (O-)', 'A পজিটিভ', 'B নেগেটিভ'],
    correctIndex: 1,
    explanationEn:
      'O Negative (O−) RBCs lack A, B, and Rh antigens, so they can be transfused to any blood group. AB+ is the Universal Recipient.',
    explanationBn:
      'O নেগেটিভ (O−) রক্তে A, B বা Rh অ্যান্টিজেন থাকে না, তাই এটি সবাইকে দেওয়া যায়। আর AB+ হলো সার্বজনীন গ্রহীতা।',
  },
  {
    id: 'sci-06',
    subject: 'science',
    difficulty: 'basic',
    exams: ['agniveer-gd', 'ssc-gd', 'kp'],
    questionEn: 'Sound waves CANNOT travel through which of the following?',
    questionBn: 'শব্দ তরঙ্গ নিচের কোন মাধ্যমের মধ্য দিয়ে প্রবাহিত হতে পারে না?',
    optionsEn: ['Steel', 'Water', 'Air', 'Vacuum'],
    optionsBn: ['ইস্পাত', 'জল', 'বায়ু', 'শূন্যস্থান (Vacuum)'],
    correctIndex: 3,
    explanationEn:
      'Sound is a mechanical longitudinal wave requiring a material medium. It travels fastest in solids (steel) and cannot travel in a vacuum.',
    explanationBn:
      'শব্দ একটি স্থিতিস্থাপক যান্ত্রিক তরঙ্গ, যার বিস্তারের জন্য জড় মাধ্যমের প্রয়োজন। শূন্যস্থানে শব্দ চলাচল করতে পারে না।',
  },
  {
    id: 'sci-07',
    subject: 'science',
    difficulty: 'basic',
    exams: ['agniveer-gd', 'ssc-gd', 'kp', 'wbp'],
    questionEn: 'Which gas is commonly known as "Laughing Gas"?',
    questionBn: 'কোন গ্যাসটি সাধারণত "লাফিং গ্যাস" (Laughing Gas) নামে পরিচিত?',
    optionsEn: ['Nitric Oxide (NO)', 'Nitrous Oxide (N₂O)', 'Nitrogen Dioxide (NO₂)', 'Carbon Monoxide (CO)'],
    optionsBn: ['নাইট্রিক অক্সাইড (NO)', 'নাইট্রাস অক্সাইড (N₂O)', 'নাইট্রোজেন ডাই-অক্সাইড (NO₂)', 'কার্বন মনোক্সাইড (CO)'],
    correctIndex: 1,
    explanationEn:
      'Nitrous Oxide (N₂O) is called laughing gas and is also used as a mild anesthetic in dentistry.',
    explanationBn:
      'নাইট্রাস অক্সাইড (N₂O)-কে লাফিং গ্যাস বলা হয়; এটি দন্তচিকিৎসায় মৃদু অ্যানাস্থেটিক হিসেবেও ব্যবহৃত হয়।',
  },
  {
    id: 'sci-08',
    subject: 'science',
    difficulty: 'moderate',
    exams: ['agniveer-gd', 'kp', 'wbp'],
    questionEn: 'Which type of mirror is used as a rear-view mirror in vehicles?',
    questionBn: 'যানবাহনের রিয়ার-ভিউ (পেছনের দৃশ্য দেখার) আয়নায় কোন ধরনের দর্পণ ব্যবহৃত হয়?',
    optionsEn: ['Concave Mirror', 'Convex Mirror', 'Plane Mirror', 'Cylindrical Mirror'],
    optionsBn: ['অবতল দর্পণ', 'উত্তল দর্পণ (Convex)', 'সমতল দর্পণ', 'চোঙাকৃতি দর্পণ'],
    correctIndex: 1,
    explanationEn:
      'A Convex Mirror always forms an erect, diminished image and provides a wider field of view, making it ideal for vehicle rear-view mirrors.',
    explanationBn:
      'উত্তল দর্পণ সর্বদা সোজা ও ক্ষুদ্র প্রতিবিম্ব তৈরি করে এবং অনেক বড় এলাকা দেখতে সাহায্য করে, তাই এটি গাড়ির রিয়ার-ভিউ আয়নায় ব্যবহৃত হয়।',
  },
  {
    id: 'sci-09',
    subject: 'science',
    difficulty: 'moderate',
    exams: ['agniveer-gd', 'ssc-gd', 'wbp'],
    questionEn: 'What is the approximate normal pH value of human blood?',
    questionBn: 'মানুষের রক্তের স্বাভাবিক pH মান প্রায় কত?',
    optionsEn: ['5.4', '7.0', '7.4', '8.6'],
    optionsBn: ['৫.৪', '৭.০', '৭.৪', '৮.৬'],
    correctIndex: 2,
    explanationEn:
      'Human blood is slightly alkaline with a tightly regulated pH range of 7.35 to 7.45 (average 7.4).',
    explanationBn:
      'মানুষের রক্ত সামান্য ক্ষারীয় এবং এর স্বাভাবিক pH মান ৭.৩৫ থেকে ৭.৪৫ (গড়ে ৭.৪)।',
  },
  {
    id: 'sci-10',
    subject: 'science',
    difficulty: 'basic',
    exams: ['agniveer-gd', 'ssc-gd', 'kp', 'wbp'],
    questionEn: 'Which metal remains in liquid state at normal room temperature?',
    questionBn: 'কোন ধাতু স্বাভাবিক কক্ষ তাপমাত্রায় তরল অবস্থায় থাকে?',
    optionsEn: ['Sodium', 'Mercury', 'Gallium', 'Bromine'],
    optionsBn: ['সোডিয়াম', 'পারদ (Mercury)', 'গ্যালিয়াম', 'ব্রোমিন'],
    correctIndex: 1,
    explanationEn:
      'Mercury (Hg) is the only metal that is liquid at standard room temperature (~25°C). Note: Bromine is a liquid non-metal.',
    explanationBn:
      'পারদ (Hg) একমাত্র ধাতু যা স্বাভাবিক কক্ষ তাপমাত্রায় তরল থাকে। (ব্রোমিন হলো তরল অধাতু)।',
  },
  {
    id: 'sci-11',
    subject: 'science',
    difficulty: 'moderate',
    exams: ['agniveer-gd', 'ssc-gd', 'kp'],
    questionEn: 'Which acid is present in vinegar?',
    questionBn: 'ভিনিগারে (Vinegar) নিচের কোন অ্যাসিড উপস্থিত থাকে?',
    optionsEn: ['Citric Acid', 'Acetic Acid', 'Lactic Acid', 'Formic Acid'],
    optionsBn: ['সাইট্রিক অ্যাসিড', 'অ্যাসিটিক অ্যাসিড', 'ল্যাকটিক অ্যাসিড', 'ফর্মিক অ্যাসিড'],
    correctIndex: 1,
    explanationEn:
      'Vinegar contains 5–8% Acetic Acid (CH₃COOH). Citric acid is in lemons, Lactic acid in curd, and Formic acid in ant stings.',
    explanationBn:
      'ভিনিগারে ৫–৮% অ্যাসিটিক অ্যাসিড (CH₃COOH) থাকে। লেবুতে সাইট্রিক, দইয়ে ল্যাকটিক এবং পিঁপড়ের হুলে ফর্মিক অ্যাসিড থাকে।',
  },
  {
    id: 'sci-12',
    subject: 'science',
    difficulty: 'moderate',
    exams: ['agniveer-gd', 'wbp', 'ssc-gd'],
    questionEn: 'Which vitamin is essential for normal blood clotting?',
    questionBn: 'রক্ত জমাট বাঁধতে (Blood Clotting) কোন ভিটামিন অত্যন্ত জরুরি?',
    optionsEn: ['Vitamin E', 'Vitamin K', 'Vitamin B12', 'Vitamin C'],
    optionsBn: ['ভিটামিন E', 'ভিটামিন K', 'ভিটামিন B12', 'ভিটামিন C'],
    correctIndex: 1,
    explanationEn:
      'Vitamin K (Phylloquinone) helps the liver synthesize prothrombin and other clotting factors needed to stop bleeding.',
    explanationBn:
      'ভিটামিন K যকৃতে প্রোথ্রম্বিন তৈরিতে সাহায্য করে, যা ক্ষতস্থানে রক্ত জমাট বাঁধার জন্য অপরিহার্য।',
  },
  {
    id: 'sci-13',
    subject: 'science',
    difficulty: 'basic',
    exams: ['agniveer-gd', 'ssc-gd', 'kp'],
    questionEn: 'What is the approximate speed of light in a vacuum?',
    questionBn: 'শূন্যস্থানে আলোর গতিবেগ প্রায় কত?',
    optionsEn: ['3 × 10⁵ m/s', '3 × 10⁶ m/s', '3 × 10⁸ m/s', '3 × 10¹⁰ m/s'],
    optionsBn: ['৩ × ১০⁵ মি/সে', '৩ × ১০⁶ মি/সে', '৩ × ১০⁸ মি/সে', '৩ × ১০¹⁰ মি/সে'],
    correctIndex: 2,
    explanationEn:
      'Light travels in vacuum at c ≈ 3 × 10⁸ m/s (3,00,000 km per second).',
    explanationBn:
      'শূন্যস্থানে আলোর গতিবেগ প্রায় ৩ × ১০⁸ মিটার/সেকেন্ড (অর্থাৎ প্রতি সেকেন্ডে ৩ লক্ষ কিলোমিটার)।',
  },
  {
    id: 'sci-14',
    subject: 'science',
    difficulty: 'moderate',
    exams: ['agniveer-gd', 'kp', 'wbp'],
    questionEn: 'Which is the largest internal gland in the human body?',
    questionBn: 'মানবদেহের বৃহত্তম গ্রন্থি (Largest Gland) কোনটি?',
    optionsEn: ['Pancreas', 'Thyroid', 'Liver', 'Pituitary'],
    optionsBn: ['অগ্ন্যাশয়', 'থাইরয়েড', 'যকৃৎ (Liver)', 'পিটুইটারি'],
    correctIndex: 2,
    explanationEn:
      'The Liver is the largest gland in the human body (weighing ~1.5 kg) and secretes bile juice for fat emulsification.',
    explanationBn:
      'যকৃৎ বা লিভার হলো মানবদেহের বৃহত্তম গ্রন্থি (ওজন প্রায় ১.৫ কেজি), যা পিত্তরস ক্ষরণ করে।',
  },
  {
    id: 'sci-15',
    subject: 'science',
    difficulty: 'moderate',
    exams: ['agniveer-gd', 'ssc-gd', 'wbp'],
    questionEn: 'Which instrument is used to measure atmospheric pressure?',
    questionBn: 'বায়ুমণ্ডলীয় চাপ পরিমাপের জন্য কোন যন্ত্র ব্যবহৃত হয়?',
    optionsEn: ['Hygrometer', 'Barometer', 'Anemometer', 'Lactometer'],
    optionsBn: ['হাইগ্রোমিটার', 'ব্যারোমিটার', 'অ্যানিমোমিটার', 'ল্যাকটোমিটার'],
    correctIndex: 1,
    explanationEn:
      'A Barometer measures atmospheric pressure. Hygrometer measures humidity, Anemometer measures wind speed, and Lactometer checks milk purity.',
    explanationBn:
      'ব্যারোমিটার দিয়ে বায়ুমণ্ডলের চাপ মাপা হয়। হাইগ্রোমিটার আর্দ্রতা, অ্যানিমোমিটার বাতাসের বেগ ও ল্যাকটোমিটার দুধের বিশুদ্ধতা মাপে।',
  },
  {
    id: 'sci-16',
    subject: 'science',
    difficulty: 'moderate',
    exams: ['agniveer-gd', 'ssc-gd'],
    questionEn: 'Which Newton’s Law explains the recoil of a rifle when a bullet is fired?',
    questionBn: 'বন্দুক থেকে গুলি ছোড়ার সময় বন্দুকের পেছনে ধাক্কা লাগা নিউটনের কোন সূত্রের উদাহরণ?',
    optionsEn: ['First Law (Inertia)', 'Second Law (F = ma)', 'Third Law (Action-Reaction)', 'Law of Gravitation'],
    optionsBn: ['প্রথম সূত্র (জাড্য)', 'দ্বিতীয় সূত্র (F = ma)', 'তৃতীয় সূত্র (ক্রিয়া-প্রতিক্রিয়া)', 'মহাকর্ষ সূত্র'],
    correctIndex: 2,
    explanationEn:
      'By Newton’s Third Law of Motion, every action has an equal and opposite reaction: the forward force on the bullet produces an equal backward recoil on the gun.',
    explanationBn:
      'নিউটনের তৃতীয় গতিসূত্র অনুযায়ী প্রত্যেক ক্রিয়ার সমান ও বিপরীত প্রতিক্রিয়া আছে; গুলির সামনের বেগের বিপরীতে বন্দুক পেছনে ধাক্কা দেয়।',
  },
  {
    id: 'sci-17',
    subject: 'science',
    difficulty: 'hard',
    exams: ['agniveer-gd', 'ssc-gd', 'kp', 'wbp'],
    questionEn: 'Which lens is used to correct Myopia (short-sightedness)?',
    questionBn: 'মায়োপিয়া বা নিকটদৃষ্টি ত্রুটি দূর করতে কোন ধরনের লেন্স ব্যবহৃত হয়?',
    optionsEn: ['Convex Lens', 'Concave Lens', 'Cylindrical Lens', 'Bifocal Lens'],
    optionsBn: ['উত্তল লেন্স', 'অবতল লেন্স (Concave)', 'চোঙাকৃতি লেন্স', 'বাইফোকাল লেন্স'],
    correctIndex: 1,
    explanationEn:
      'In Myopia, the image forms in front of the retina; a diverging Concave Lens shifts the focus back onto the retina. Convex lens corrects Hypermetropia.',
    explanationBn:
      'মায়োপিয়ায় প্রতিবিম্ব রেটিনার সামনে গঠিত হয়; অবতল লেন্স (Concave) আলোকরশ্মি অপসারিত করে রেটিনায় ফোকাস ফিরিয়ে আনে।',
  },
  {
    id: 'sci-18',
    subject: 'science',
    difficulty: 'hard',
    exams: ['agniveer-gd', 'ssc-gd'],
    questionEn: 'What is the chemical composition of "Aqua Regia" that dissolves gold and platinum?',
    questionBn: 'সোনা ও প্ল্যাটিনাম দ্রবীভূতকারী "অ্যাকোয়া রিজিয়া" (অম্লরাজ)-এর রাসায়নিক অনুপাত কী?',
    optionsEn: ['3 HCl : 1 HNO₃', '1 HCl : 3 HNO₃', '3 H₂SO₄ : 1 HCl', '2 HNO₃ : 1 H₂SO₄'],
    optionsBn: ['৩ ভাগ HCl : ১ ভাগ HNO₃', '১ ভাগ HCl : ৩ ভাগ HNO₃', '৩ ভাগ H₂SO₄ : ১ ভাগ HCl', '২ ভাগ HNO₃ : ১ ভাগ H₂SO₄'],
    correctIndex: 0,
    explanationEn:
      'Aqua Regia is a freshly prepared 3:1 molar mixture of concentrated Hydrochloric Acid (HCl) and concentrated Nitric Acid (HNO₃).',
    explanationBn:
      'অ্যাকোয়া রিজিয়া হলো ৩ ভাগ গাঢ় হাইড্রোক্লোরিক অ্যাসিড (HCl) এবং ১ ভাগ গাঢ় নাইট্রিক অ্যাসিডের (HNO₃) মিশ্রণ।',
  },
  {
    id: 'sci-19',
    subject: 'science',
    difficulty: 'hard',
    exams: ['agniveer-gd', 'wbp', 'kp'],
    questionEn: 'Which part of the human brain regulates body temperature, hunger, and thirst?',
    questionBn: 'মানব মস্তিষ্কের কোন অংশ দেহের তাপমাত্রা, ক্ষুধা ও তৃষ্ণা নিয়ন্ত্রণ করে?',
    optionsEn: ['Cerebellum', 'Medulla Oblongata', 'Hypothalamus', 'Pons'],
    optionsBn: ['সেরিবেলাম', 'মেডুলা অবলংগাটা', 'হাইপোথ্যালামাস', 'পন্স'],
    correctIndex: 2,
    explanationEn:
      'The Hypothalamus acts as the body’s thermostat and regulates hunger, thirst, and pituitary hormone release. Cerebellum controls balance.',
    explanationBn:
      'হাইপোথ্যালামাস দেহের তাপমাত্রা, ক্ষুধা, তৃষ্ণা ও হরমোন ক্ষরণ নিয়ন্ত্রণ করে। সেরিবেলাম দেহের ভারসাম্য বজায় রাখে।',
  },
  {
    id: 'sci-20',
    subject: 'science',
    difficulty: 'hard',
    exams: ['agniveer-gd', 'ssc-gd', 'wbp'],
    questionEn: 'Which radioactive isotope is used in carbon dating to determine the age of fossils?',
    questionBn: 'জীবাশ্মের বয়স নির্ধারণের (Carbon Dating) জন্য কোন তেজস্ক্রিয় আইসোটোপ ব্যবহৃত হয়?',
    optionsEn: ['Carbon-12', 'Carbon-14', 'Uranium-235', 'Cobalt-60'],
    optionsBn: ['কার্বন-১২', 'কার্বন-১৪ (C-14)', 'ইউরেনিয়াম-২৩৫', 'কোবাল্ট-৬০'],
    correctIndex: 1,
    explanationEn:
      'Carbon-14 (half-life ≈ 5,730 years) is used in radiocarbon dating of organic fossils; Cobalt-60 is used in cancer radiotherapy.',
    explanationBn:
      'কার্বন-১৪ (অর্ধায়ু প্রায় ৫,৭৩০ বছর) জীবাশ্মের বয়স নির্ণয়ে ব্যবহৃত হয়; আর কোবাল্ট-৬০ ক্যান্সার চিকিৎসায় ব্যবহৃত হয়।',
  },
  {
    id: 'sci-21',
    subject: 'science',
    difficulty: 'hard',
    exams: ['agniveer-gd', 'ssc-gd', 'kp'],
    questionEn: 'Which alloy is composed mainly of Copper (Cu) and Tin (Sn)?',
    questionBn: 'তামা (Cu) ও টিন (Sn)-এর সংমিশ্রণে নিচের কোন সংকর ধাতু তৈরি হয়?',
    optionsEn: ['Brass', 'Bronze', 'Solder', 'Nichrome'],
    optionsBn: ['পিতল (Brass)', 'ব্রোঞ্জ (Bronze)', 'সোল্ডার', 'নাইক্রোম'],
    correctIndex: 1,
    explanationEn:
      'Bronze = Copper + Tin (Cu + Sn). Brass = Copper + Zinc (Cu + Zn). Solder = Lead + Tin (Pb + Sn).',
    explanationBn:
      'ব্রোঞ্জ = তামা + টিন (Cu + Sn)। পিতল (Brass) = তামা + দস্তা (Cu + Zn)। সোল্ডার = সিসা + টিন।',
  },

  // -------------------- CURATED REASONING & INTELLIGENCE --------------------
  {
    id: 'rsn-01',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Doctor : Hospital :: Teacher : ?',
    questionBn: 'ডাক্তার : হাসপাতাল :: শিক্ষক : ?',
    optionsEn: ['Book', 'School', 'Student', 'Exam'],
    optionsBn: ['বই', 'বিদ্যালয় (School)', 'ছাত্র', 'পরীক্ষা'],
    correctIndex: 1,
    explanationEn:
      'Analogy of Profession & Workplace: A Doctor works in a Hospital, so a Teacher works in a School.',
    explanationBn:
      'পেশা ও কর্মস্থলের সম্পর্ক: ডাক্তার হাসপাতালে কাজ করেন, একইভাবে শিক্ষক বিদ্যালয়ে (School) কাজ করেন।',
  },
  {
    id: 'rsn-02',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Find the odd one out: 16, 25, 36, 48, 64',
    questionBn: 'অমিল সংখ্যাটি খুঁজুন: ১৬, ২৫, ৩৬, ৪৮, ৬৪',
    optionsEn: ['25', '36', '48', '64'],
    optionsBn: ['২৫', '৩৬', '৪৮', '৬৪'],
    correctIndex: 2,
    explanationEn:
      '16 (4²), 25 (5²), 36 (6²), and 64 (8²) are all perfect squares. Only 48 is NOT a perfect square.',
    explanationBn:
      '১৬ (৪²), ২৫ (৫²), ৩৬ (৬²) ও ৬৪ (৮²) সবই পূর্ণবর্গ সংখ্যা। একমাত্র ৪৮ পূর্ণবর্গ সংখ্যা নয়।',
  },
  {
    id: 'rsn-03',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'Pointing to a photograph, Amit says, "He is the only son of my grandfather." How is the man related to Amit?',
    questionBn: 'একটি ছবির দিকে নির্দেশ করে অমিত বলল, "উনি আমার ঠাকুরদার একমাত্র পুত্র।" লোকটি অমিতের কে হন?',
    optionsEn: ['Brother', 'Uncle', 'Father', 'Cousin'],
    optionsBn: ['ভাই', 'কাকা', 'বাবা (Father)', 'মামাতো ভাই'],
    correctIndex: 2,
    explanationEn:
      'The only son of Amit’s paternal grandfather must be Amit’s own Father.',
    explanationBn:
      'অমিতের ঠাকুরদার একমাত্র পুত্র অর্থাৎ অমিতের নিজের বাবা।',
  },
  {
    id: 'rsn-04',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'If Monday falls on the 1st of a month, which day will fall on the 22nd of the same month?',
    questionBn: 'কোনো মাসের ১ তারিখ সোমবার হলে, ওই মাসের ২২ তারিখ কী বার হবে?',
    optionsEn: ['Sunday', 'Monday', 'Tuesday', 'Wednesday'],
    optionsBn: ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার'],
    correctIndex: 1,
    explanationEn:
      'Difference = 22 − 1 = 21 days. Since 21 ÷ 7 = 3 exact weeks (remainder 0), the 22nd is also Monday.',
    explanationBn:
      'দিনের পার্থক্য = ২২ − ১ = ২১ দিন। ২১ কে ৭ দিয়ে ভাগ করলে ভাগশেষ ০ হয়, তাই ২২ তারিখও সোমবারই হবে।',
  },
  {
    id: 'rsn-05',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['kp', 'wbp', 'ssc-gd'],
    questionEn: 'In a row of 30 students, Riya is 12th from the left end. What is her rank from the right end?',
    questionBn: '৩০ জন ছাত্রছাত্রীর সারিতে রিয়া বাঁ দিক থেকে ১২তম স্থানে আছে। ডান দিক থেকে তার স্থান কততম?',
    optionsEn: ['18th', '19th', '20th', '17th'],
    optionsBn: ['১৮তম', '১৯তম', '২০তম', '১৭তম'],
    correctIndex: 1,
    explanationEn:
      'Shortcut Formula: Rank from Right = (Total − Rank from Left) + 1 = (30 − 12) + 1 = 19th.',
    explanationBn:
      'শর্টকাট সূত্র: ডান দিক থেকে স্থান = (মোট সংখ্যা − বাঁ দিকের স্থান) + ১ = (৩০ − ১২) + ১ = ১৯তম।',
  },
  {
    id: 'rsn-06',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'What is the smaller angle between the hour and minute hands of a clock at 4:20?',
    questionBn: 'ঘড়িতে ঠিক ৪:২০ বাজলে ঘণ্টার কাঁটা ও মিনিটের কাঁটার মধ্যবর্তী ক্ষুদ্রতম কোণ কত ডিগ্রি?',
    optionsEn: ['0°', '10°', '15°', '20°'],
    optionsBn: ['০°', '১০°', '১৫°', '২০°'],
    correctIndex: 1,
    explanationEn:
      'Formula: |30H − 5.5M| = |30(4) − 5.5(20)| = |120 − 110| = 10°.',
    explanationBn:
      'শর্টকাট সূত্র: |30H − 5.5M| = |30(৪) − 5.5(২০)| = |১২০ − ১১০| = ১০°।',
  },
  {
    id: 'rsn-07',
    subject: 'reasoning',
    difficulty: 'hard',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'All Pens are Books. Some Books are Bags. Which conclusion definitely follows?',
    questionBn: 'সব কলম হয় বই। কিছু বই হয় ব্যাগ। কোন সিদ্ধান্তটি নিশ্চিতভাবে সঠিক?',
    optionsEn: [
      'All Bags are Pens',
      'Some Books are Pens',
      'No Pen is a Bag',
      'All Books are Pens',
    ],
    optionsBn: [
      'সব ব্যাগ হয় কলম',
      'কিছু বই হয় কলম',
      'কোনো কলম ব্যাগ নয়',
      'সব বই হয় কলম',
    ],
    correctIndex: 1,
    explanationEn:
      'Since "All Pens are Books" (A-type statement), its valid converse is always "Some Books are Pens". No direct link between Pens and Bags is guaranteed.',
    explanationBn:
      '"সব কলম হয় বই" হলে এর নিশ্চিত রূপান্তর হলো "কিছু বই হয় কলম"। কলম ও ব্যাগের মধ্যে কোনো নিশ্চিত সম্পর্ক বলা হয়নি।',
  },
  {
    id: 'rsn-08',
    subject: 'reasoning',
    difficulty: 'hard',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'How many times do the hands of a clock coincide (overlap) in 24 hours?',
    questionBn: '২৪ ঘণ্টায় একটি ঘড়ির ঘণ্টার ও মিনিটের কাঁটা মোট কতবার একে অপরের সাথে মিলে যায়?',
    optionsEn: ['20 times', '22 times', '24 times', '44 times'],
    optionsBn: ['২০ বার', '২২ বার', '২৪ বার', '৪৪ বার'],
    correctIndex: 1,
    explanationEn:
      'The hands coincide 11 times in 12 hours (between 11 and 1 they coincide only once at 12:00), so in 24 hours they coincide 11 × 2 = 22 times.',
    explanationBn:
      '১২ ঘণ্টায় কাঁটা দুটি ১১ বার মেলে (১১টা থেকে ১টার মধ্যে কেবল ১২টায় একবার), তাই ২৪ ঘণ্টায় ১১ × ২ = ২২ বার মেলে।',
  },
  // --- Syllogism (rsn-09 to rsn-16) ---
  {
    id: 'rsn-09',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Statements: All Dogs are Animals. All Animals are Living Beings. Which conclusion definitely follows?',
    questionBn: 'বিবৃতি: সব কুকুর হয় প্রাণী। সব প্রাণী হয় জীব। কোন সিদ্ধান্তটি নিশ্চিতভাবে সঠিক?',
    optionsEn: [
      'All Living Beings are Dogs',
      'All Dogs are Living Beings',
      'No Dog is a Living Being',
      'Some Dogs are not Animals',
    ],
    optionsBn: [
      'সব জীব হয় কুকুর',
      'সব কুকুর হয় জীব',
      'কোনো কুকুর জীব নয়',
      'কিছু কুকুর প্রাণী নয়',
    ],
    correctIndex: 1,
    explanationEn:
      'By transitive syllogism (All A are B + All B are C ⇒ All A are C), All Dogs are Living Beings.',
    explanationBn:
      'সিলোজিজমের নিয়ম অনুযায়ী (সব A হয় B + সব B হয় C ⇒ সব A হয় C), তাই সব কুকুর হয় জীব।',
  },
  {
    id: 'rsn-10',
    subject: 'reasoning',
    difficulty: 'hard',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'Statements: No Cat is a Rat. All Rats are Mice. Which conclusion definitely follows?',
    questionBn: 'বিবৃতি: কোনো বিড়াল ইঁদুর নয়। সব ইঁদুর হয় মুষিক। কোন সিদ্ধান্তটি নিশ্চিতভাবে সঠিক?',
    optionsEn: [
      'No Cat is a Mouse',
      'All Mice are Rats',
      'Some Mice are not Cats',
      'All Cats are Mice',
    ],
    optionsBn: [
      'কোনো বিড়াল মুষিক নয়',
      'সব মুষিক হয় ইঁদুর',
      'কিছু মুষিক বিড়াল নয়',
      'সব বিড়াল হয় মুষিক',
    ],
    correctIndex: 2,
    explanationEn:
      'Every Rat is a Mouse and no Rat is a Cat; therefore the part of Mice that are Rats can never be Cats ⇒ Some Mice are not Cats.',
    explanationBn:
      'সব ইঁদুরই মুষিক এবং কোনো ইঁদুর বিড়াল নয়; তাই মুষিকের যে অংশটি ইঁদুর তারা বিড়াল নয় ⇒ কিছু মুষিক বিড়াল নয়।',
  },
  {
    id: 'rsn-11',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Statements: Some Apples are Red. All Red things are Fruits. Which conclusion definitely follows?',
    questionBn: 'বিবৃতি: কিছু আপেল হয় লাল। সব লাল বস্তু হয় ফল। কোন সিদ্ধান্তটি নিশ্চিতভাবে সঠিক?',
    optionsEn: [
      'All Apples are Fruits',
      'Some Apples are Fruits',
      'All Fruits are Red',
      'No Apple is a Fruit',
    ],
    optionsBn: [
      'সব আপেল হয় ফল',
      'কিছু আপেল হয় ফল',
      'সব ফল হয় লাল',
      'কোনো আপেল ফল নয়',
    ],
    correctIndex: 1,
    explanationEn:
      'The Apples that are Red must also be Fruits (Some A are B + All B are C ⇒ Some A are C).',
    explanationBn:
      'যে আপেলগুলো লাল, সেগুলো অবশ্যই ফল (কিছু A হয় B + সব B হয় C ⇒ কিছু A হয় C)।',
  },
  {
    id: 'rsn-12',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['agniveer-gd', 'ssc-gd', 'kp', 'wbp'],
    questionEn: 'Statements: All Soldiers are Brave. No Brave person is a Coward. Which conclusion definitely follows?',
    questionBn: 'বিবৃতি: সব সৈনিক হয় সাহসী। কোনো সাহসী ব্যক্তি কাপুরুষ নয়। কোন সিদ্ধান্তটি নিশ্চিতভাবে সঠিক?',
    optionsEn: [
      'Some Soldiers are Cowards',
      'No Soldier is a Coward',
      'All Brave persons are Soldiers',
      'Some Cowards are Brave',
    ],
    optionsBn: [
      'কিছু সৈনিক হয় কাপুরুষ',
      'কোনো সৈনিক কাপুরুষ নয়',
      'সব সাহসী ব্যক্তি হয় সৈনিক',
      'কিছু কাপুরুষ হয় সাহসী',
    ],
    correctIndex: 1,
    explanationEn:
      'All Soldiers lie completely inside Brave, and Brave has zero overlap with Cowards ⇒ No Soldier is a Coward.',
    explanationBn:
      'সব সৈনিক সাহসীর ভেতরে এবং সাহসীর সাথে কাপুরুষের কোনো মিল নেই ⇒ কোনো সৈনিক কাপুরুষ নয়।',
  },
  {
    id: 'rsn-13',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'Statements: All Squares are Rectangles. All Rectangles are Polygons. Which conclusion definitely follows?',
    questionBn: 'বিবৃতি: সব বর্গক্ষেত্র হয় আয়তক্ষেত্র। সব আয়তক্ষেত্র হয় বহুভুজ। কোন সিদ্ধান্তটি নিশ্চিতভাবে সঠিক?',
    optionsEn: [
      'Some Polygons are Squares',
      'All Polygons are Squares',
      'No Polygon is a Square',
      'All Rectangles are Squares',
    ],
    optionsBn: [
      'কিছু বহুভুজ হয় বর্গক্ষেত্র',
      'সব বহুভুজ হয় বর্গক্ষেত্র',
      'কোনো বহুভুজ বর্গক্ষেত্র নয়',
      'সব আয়তক্ষেত্র হয় বর্গক্ষেত্র',
    ],
    correctIndex: 0,
    explanationEn:
      'All Squares are Polygons, and the valid converse of "All A are C" is always "Some C are A" ⇒ Some Polygons are Squares.',
    explanationBn:
      'সব বর্গক্ষেত্রই বহুভুজ, আর "সব A হয় C"-এর নিশ্চিত রূপান্তর হলো "কিছু C হয় A" ⇒ কিছু বহুভুজ হয় বর্গক্ষেত্র।',
  },
  {
    id: 'rsn-14',
    subject: 'reasoning',
    difficulty: 'hard',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'Statements: Some Teachers are Singers. Some Singers are Dancers. Which conclusion definitely follows?',
    questionBn: 'বিবৃতি: কিছু শিক্ষক হয় গায়ক। কিছু গায়ক হয় নৃত্যশিল্পী। কোন সিদ্ধান্তটি নিশ্চিতভাবে সঠিক?',
    optionsEn: [
      'Some Teachers are Dancers',
      'All Dancers are Singers',
      'Some Singers are Teachers',
      'No Teacher is a Dancer',
    ],
    optionsBn: [
      'কিছু শিক্ষক হয় নৃত্যশিল্পী',
      'সব নৃত্যশিল্পী হয় গায়ক',
      'কিছু গায়ক হয় শিক্ষক',
      'কোনো শিক্ষক নৃত্যশিল্পী নয়',
    ],
    correctIndex: 2,
    explanationEn:
      'Two "Some" statements give no definite link between Teachers and Dancers, but "Some Teachers are Singers" always implies "Some Singers are Teachers".',
    explanationBn:
      'দুটি "কিছু" বিবৃতি থেকে শিক্ষক ও নৃত্যশিল্পীর নিশ্চিত সম্পর্ক পাওয়া যায় না, তবে "কিছু শিক্ষক হয় গায়ক" থেকে নিশ্চিতভাবে "কিছু গায়ক হয় শিক্ষক" সঠিক।',
  },
  {
    id: 'rsn-15',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Statements: All Rivers are Water Bodies. No Water Body is a Desert. Which conclusion definitely follows?',
    questionBn: 'বিবৃতি: সব নদী হয় জলাশয়। কোনো জলাশয় মরুভূমি নয়। কোন সিদ্ধান্তটি নিশ্চিতভাবে সঠিক?',
    optionsEn: [
      'Some Rivers are Deserts',
      'All Water Bodies are Rivers',
      'No River is a Desert',
      'Some Deserts are Rivers',
    ],
    optionsBn: [
      'কিছু নদী হয় মরুভূমি',
      'সব জলাশয় হয় নদী',
      'কোনো নদী মরুভূমি নয়',
      'কিছু মরুভূমি হয় নদী',
    ],
    correctIndex: 2,
    explanationEn:
      'Since all Rivers are Water Bodies and no Water Body is a Desert, No River can be a Desert.',
    explanationBn:
      'যেহেতু সব নদীই জলাশয় এবং কোনো জলাশয় মরুভূমি নয়, তাই কোনো নদী মরুভূমি হতে পারে না।',
  },
  {
    id: 'rsn-16',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Statements: Some Cars are Trains. All Trains are Vehicles. Which conclusion definitely follows?',
    questionBn: 'বিবৃতি: কিছু গাড়ি হয় ট্রেন। সব ট্রেন হয় যানবাহন। কোন সিদ্ধান্তটি নিশ্চিতভাবে সঠিক?',
    optionsEn: [
      'All Cars are Vehicles',
      'Some Cars are Vehicles',
      'All Vehicles are Trains',
      'No Car is a Vehicle',
    ],
    optionsBn: [
      'সব গাড়ি হয় যানবাহন',
      'কিছু গাড়ি হয় যানবাহন',
      'সব যানবাহন হয় ট্রেন',
      'কোনো গাড়ি যানবাহন নয়',
    ],
    correctIndex: 1,
    explanationEn:
      'The Cars that are Trains are automatically Vehicles ⇒ Some Cars are Vehicles.',
    explanationBn:
      'যে গাড়িগুলো ট্রেন, সেগুলো অবশ্যই যানবাহন ⇒ কিছু গাড়ি হয় যানবাহন।',
  },
  // --- Word & General Analogies (rsn-17 to rsn-26) ---
  {
    id: 'rsn-17',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['ssc-gd', 'agniveer-gd', 'kp', 'wbp'],
    questionEn: 'India : Rupee :: Japan : ?',
    questionBn: 'ভারত : রুপি :: জাপান : ?',
    optionsEn: ['Dollar', 'Yen', 'Taka', 'Yuan'],
    optionsBn: ['ডলার', 'ইয়েন (Yen)', 'টাকা', 'ইউয়ান'],
    correctIndex: 1,
    explanationEn:
      'Country & Currency analogy: India’s currency is Rupee, and Japan’s official currency is Yen.',
    explanationBn:
      'দেশ ও মুদ্রার সম্পর্ক: ভারতের মুদ্রা রুপি, একইভাবে জাপানের মুদ্রা ইয়েন (Yen)।',
  },
  {
    id: 'rsn-18',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['agniveer-gd', 'ssc-gd', 'kp', 'wbp'],
    questionEn: 'Thermometer : Temperature :: Barometer : ?',
    questionBn: 'থার্মোমিটার : তাপমাত্রা :: ব্যারোমিটার : ?',
    optionsEn: ['Humidity', 'Atmospheric Pressure', 'Wind Speed', 'Earthquake'],
    optionsBn: ['আর্দ্রতা', 'বায়ুমণ্ডলীয় চাপ', 'বাতাসের গতি', 'ভূমিকম্প'],
    correctIndex: 1,
    explanationEn:
      'Instrument & Measurement: Thermometer measures Temperature; Barometer measures Atmospheric Pressure.',
    explanationBn:
      'যন্ত্র ও পরিমাপ: থার্মোমিটার দিয়ে তাপমাত্রা মাপা হয়; ব্যারোমিটার দিয়ে বায়ুমণ্ডলীয় চাপ মাপা হয়।',
  },
  {
    id: 'rsn-19',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Author : Book :: Sculptor : ?',
    questionBn: 'লেখক : বই :: ভাস্কর (Sculptor) : ?',
    optionsEn: ['Poem', 'Statue', 'Painting', 'Song'],
    optionsBn: ['কবিতা', 'মূর্তি (Statue)', 'চিত্রকর্ম', 'গান'],
    correctIndex: 1,
    explanationEn:
      'Creator & Creation: An Author writes a Book, and a Sculptor carves a Statue.',
    explanationBn:
      'স্রষ্টা ও সৃষ্টি: লেখক বই রচনা করেন, একইভাবে ভাস্কর মূর্তি (Statue) নির্মাণ করেন।',
  },
  {
    id: 'rsn-20',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'agniveer-gd', 'kp', 'wbp'],
    questionEn: 'Eye : Myopia :: Teeth : ?',
    questionBn: 'চোখ : মায়োপিয়া :: দাঁত : ?',
    optionsEn: ['Cataract', 'Pyorrhea', 'Eczema', 'Asthma'],
    optionsBn: ['ছানি (Cataract)', 'পায়োরিয়া (Pyorrhea)', 'একজিমা', 'হাঁপানি'],
    correctIndex: 1,
    explanationEn:
      'Organ & Disease: Myopia is a disorder of the Eye; Pyorrhea is a disease of the Teeth and gums.',
    explanationBn:
      'অঙ্গ ও রোগ: মায়োপিয়া চোখের রোগ; একইভাবে পায়োরিয়া (Pyorrhea) দাঁত ও মাড়ির রোগ।',
  },
  {
    id: 'rsn-21',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Bird : Nest :: Bee : ?',
    questionBn: 'পাখি : বাসা :: মৌমাছি : ?',
    optionsEn: ['Den', 'Hive', 'Burrow', 'Stable'],
    optionsBn: ['গুহা', 'মৌচাক (Hive)', 'গর্ত', 'আস্তাবল'],
    correctIndex: 1,
    explanationEn:
      'Animal & Dwelling: A Bird lives in a Nest, and a Bee lives in a Hive.',
    explanationBn:
      'প্রাণী ও আবাসস্থল: পাখি বাসায় থাকে, আর মৌমাছি মৌচাকে (Hive) থাকে।',
  },
  {
    id: 'rsn-22',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['agniveer-gd', 'ssc-gd', 'kp', 'wbp'],
    questionEn: 'Heart : Cardiologist :: Brain : ?',
    questionBn: 'হৃৎপিণ্ড : কার্ডিওলজিস্ট :: মস্তিষ্ক : ?',
    optionsEn: ['Dermatologist', 'Neurologist', 'Nephrologist', 'Ophthalmologist'],
    optionsBn: ['ডার্মাটোলজিস্ট', 'নিউরোলজিস্ট (Neurologist)', 'নেফ্রোলজিস্ট', 'অপথ্যালমোলজিস্ট'],
    correctIndex: 1,
    explanationEn:
      'Organ & Specialist: Cardiologist treats the Heart; Neurologist treats the Brain and nervous system.',
    explanationBn:
      'অঙ্গ ও বিশেষজ্ঞ চিকিৎসক: কার্ডিওলজিস্ট হৃৎপিণ্ডের চিকিৎসক; নিউরোলজিস্ট মস্তিষ্ক ও স্নায়ুতন্ত্রের চিকিৎসক।',
  },
  {
    id: 'rsn-23',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'Marathon : Race :: Hibernation : ?',
    questionBn: 'ম্যারাথন : দৌড় :: শীতনিদ্রা (Hibernation) : ?',
    optionsEn: ['Winter', 'Bear', 'Sleep', 'Dream'],
    optionsBn: ['শীতকাল', 'ভাল্লুক', 'ঘুম (Sleep)', 'স্বপ্ন'],
    correctIndex: 2,
    explanationEn:
      'A Marathon is a long-duration Race; similarly, Hibernation is a long-duration Sleep.',
    explanationBn:
      'ম্যারাথন হলো দীর্ঘ সময়ের দৌড়; একইভাবে শীতনিদ্রা (Hibernation) হলো দীর্ঘ সময়ের ঘুম।',
  },
  {
    id: 'rsn-24',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Cobbler : Leather :: Carpenter : ?',
    questionBn: 'মুচি : চামড়া :: ছুতোর (Carpenter) : ?',
    optionsEn: ['Wood', 'Iron', 'Cloth', 'Clay'],
    optionsBn: ['কাঠ (Wood)', 'লোহা', 'কাপড়', 'মাটি'],
    correctIndex: 0,
    explanationEn:
      'Artisan & Raw Material: A Cobbler works with Leather, and a Carpenter works with Wood.',
    explanationBn:
      'কারিগর ও কাঁচামাল: মুচি চামড়া নিয়ে কাজ করেন, আর ছুতোর কাঠ (Wood) নিয়ে কাজ করেন।',
  },
  {
    id: 'rsn-25',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['kp', 'wbp', 'ssc-gd', 'agniveer-gd'],
    questionEn: 'West Bengal : Kolkata :: Assam : ?',
    questionBn: 'পশ্চিমবঙ্গ : কলকাতা :: আসাম : ?',
    optionsEn: ['Guwahati', 'Dispur', 'Shillong', 'Silchar'],
    optionsBn: ['গুয়াহাটি', 'দিসপুর (Dispur)', 'শিলং', 'শিলচর'],
    correctIndex: 1,
    explanationEn:
      'State & Capital analogy: Kolkata is the capital of West Bengal, and Dispur (not Guwahati) is the capital of Assam.',
    explanationBn:
      'রাজ্য ও রাজধানী: পশ্চিমবঙ্গের রাজধানী কলকাতা, আর আসামের রাজধানী দিসপুর (গুয়াহাটি নয়)।',
  },
  {
    id: 'rsn-26',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'Smoke : Pollution :: War : ?',
    questionBn: 'ধোঁয়া : দূষণ :: যুদ্ধ : ?',
    optionsEn: ['Peace', 'Victory', 'Destruction', 'Treaty'],
    optionsBn: ['শান্তি', 'বিজয়', 'ধ্বংস (Destruction)', 'চুক্তি'],
    correctIndex: 2,
    explanationEn:
      'Cause & Effect: Smoke causes Pollution, and War causes Destruction.',
    explanationBn:
      'কারণ ও ফলাফল: ধোঁয়া থেকে দূষণ হয়, একইভাবে যুদ্ধ থেকে ধ্বংস হয়।',
  },
  // --- Odd One Out / Classification (rsn-27 to rsn-34) ---
  {
    id: 'rsn-27',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Find the odd number out: 27, 64, 125, 144',
    questionBn: 'অমিল সংখ্যাটি বাছাই করুন: ২৭, ৬৪, ১২৫, ১৪৪',
    optionsEn: ['27', '64', '125', '144'],
    optionsBn: ['২৭', '৬৪', '১২৫', '১৪৪'],
    correctIndex: 3,
    explanationEn:
      '27 (3³), 64 (4³), and 125 (5³) are all perfect cubes. Only 144 (12²) is a perfect square, not a cube.',
    explanationBn:
      '২৭ (৩³), ৬৪ (৪³) ও ১২৫ (৫³) সবই পূর্ণঘন সংখ্যা। একমাত্র ১৪৪ (১২²) পূর্ণবর্গ, পূর্ণঘন নয়।',
  },
  {
    id: 'rsn-28',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Find the odd one out: January, May, July, September',
    questionBn: 'কোন মাসটি বাকিদের থেকে আলাদা: জানুয়ারি, মে, জুলাই, সেপ্টেম্বর?',
    optionsEn: ['January', 'May', 'July', 'September'],
    optionsBn: ['জানুয়ারি', 'মে', 'জুলাই', 'সেপ্টেম্বর'],
    correctIndex: 3,
    explanationEn:
      'January, May, and July each have 31 days, whereas September has only 30 days.',
    explanationBn:
      'জানুয়ারি, মে এবং জুলাই—প্রত্যেকটি ৩১ দিনের মাস, কিন্তু সেপ্টেম্বর ৩০ দিনের মাস।',
  },
  {
    id: 'rsn-29',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['agniveer-gd', 'ssc-gd', 'kp', 'wbp'],
    questionEn: 'Find the odd one out: Mercury, Venus, Moon, Mars',
    questionBn: 'অমিল শব্দটি খুঁজুন: বুধ, শুক্র, চাঁদ, মঙ্গল',
    optionsEn: ['Mercury', 'Venus', 'Moon', 'Mars'],
    optionsBn: ['বুধ', 'শুক্র', 'চাঁদ (Moon)', 'মঙ্গল'],
    correctIndex: 2,
    explanationEn:
      'Mercury, Venus, and Mars are planets orbiting the Sun, whereas Moon is a natural satellite of Earth.',
    explanationBn:
      'বুধ, শুক্র ও মঙ্গল হলো গ্রহ, কিন্তু চাঁদ হলো পৃথিবীর একটি প্রাকৃতিক উপগ্রহ।',
  },
  {
    id: 'rsn-30',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Find the odd number out: 17, 23, 29, 39',
    questionBn: 'অমিল সংখ্যাটি খুঁজুন: ১৭, ২৩, ২৯, ৩৯',
    optionsEn: ['17', '23', '29', '39'],
    optionsBn: ['১৭', '২৩', '২৯', '৩৯'],
    correctIndex: 3,
    explanationEn:
      '17, 23, and 29 are prime numbers. 39 is a composite number (39 = 3 × 13).',
    explanationBn:
      '১৭, ২৩ ও ২৯ মৌলিক সংখ্যা। একমাত্র ৩৯ যৌগিক সংখ্যা (৩৯ = ৩ × ১৩)।',
  },
  {
    id: 'rsn-31',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Find the odd one out: Triangle, Square, Circle, Cube',
    questionBn: 'অমিল জ্যামিতিক আকারটি খুঁজুন: ত্রিভুজ, বর্গক্ষেত্র, বৃত্ত, ঘনক (Cube)',
    optionsEn: ['Triangle', 'Square', 'Circle', 'Cube'],
    optionsBn: ['ত্রিভুজ', 'বর্গক্ষেত্র', 'বৃত্ত', 'ঘনক (Cube)'],
    correctIndex: 3,
    explanationEn:
      'Triangle, Square, and Circle are 2D flat shapes, whereas Cube is a 3D solid figure.',
    explanationBn:
      'ত্রিভুজ, বর্গক্ষেত্র ও বৃত্ত দ্বিমাত্রিক (2D) চিত্র, কিন্তু ঘনক (Cube) ত্রিমাত্রিক (3D) ঘনবস্তু।',
  },
  {
    id: 'rsn-32',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'Find the odd one out: Guitar, Violin, Sitar, Flute',
    questionBn: 'অমিল বাদ্যযন্ত্রটি খুঁজুন: গিটার, বেহালা, সেতার, বাঁশি',
    optionsEn: ['Guitar', 'Violin', 'Sitar', 'Flute'],
    optionsBn: ['গিটার', 'বেহালা', 'সেতার', 'বাঁশি (Flute)'],
    correctIndex: 3,
    explanationEn:
      'Guitar, Violin, and Sitar are string instruments, whereas Flute is a wind instrument.',
    explanationBn:
      'গিটার, বেহালা ও সেতার তারযন্ত্র (String instruments), কিন্তু বাঁশি বায়ুযন্ত্র (Wind instrument)।',
  },
  {
    id: 'rsn-33',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['agniveer-gd', 'ssc-gd', 'kp', 'wbp'],
    questionEn: 'Find the odd one out: Iron, Copper, Aluminium, Mercury',
    questionBn: 'অমিল ধাতুটি খুঁজুন: লোহা, তামা, অ্যালুমিনিয়াম, পারদ',
    optionsEn: ['Iron', 'Copper', 'Aluminium', 'Mercury'],
    optionsBn: ['লোহা', 'তামা', 'অ্যালুমিনিয়াম', 'পারদ (Mercury)'],
    correctIndex: 3,
    explanationEn:
      'Iron, Copper, and Aluminium are solid metals at room temperature, whereas Mercury is a liquid metal.',
    explanationBn:
      'লোহা, তামা ও অ্যালুমিনিয়াম সাধারণ তাপমাত্রায় কঠিন ধাতু, কিন্তু পারদ (Mercury) তরল ধাতু।',
  },
  {
    id: 'rsn-34',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'Find the odd letter group out: ACE, GIK, MOQ, RSV',
    questionBn: 'অমিল বর্ণগুচ্ছটি খুঁজুন: ACE, GIK, MOQ, RSV',
    optionsEn: ['ACE', 'GIK', 'MOQ', 'RSV'],
    optionsBn: ['ACE', 'GIK', 'MOQ', 'RSV'],
    correctIndex: 3,
    explanationEn:
      'ACE (+2, +2), GIK (+2, +2), and MOQ (+2, +2) follow a uniform +2 gap, whereas RSV has gaps of +1 and +3.',
    explanationBn:
      'ACE, GIK এবং MOQ—প্রতিটিতে +২, +২ ব্যবধান আছে, কিন্তু RSV-তে ব্যবধান +১ ও +৩।',
  },
  // --- Clock & Calendar Logic (rsn-35 to rsn-43) ---
  {
    id: 'rsn-35',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'If a clock shows 3:40, what time will appear in its vertical mirror image?',
    questionBn: 'একটি ঘড়িতে ৩:৪০ বাজলে, আয়নায় তার প্রতিবিম্বে কটা বাজবে?',
    optionsEn: ['8:20', '8:40', '7:20', '9:20'],
    optionsBn: ['৮:২০', '৮:৪০', '৭:২০', '৯:২০'],
    correctIndex: 0,
    explanationEn:
      'Mirror Time Shortcut: Subtract from 11:60 ⇒ 11:60 − 3:40 = 8:20.',
    explanationBn:
      'আয়নার সময়ের শর্টকাট: ১১:৬০ থেকে বিয়োগ করুন ⇒ ১১:৬০ − ৩:৪০ = ৮:২০।',
  },
  {
    id: 'rsn-36',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'If a wall clock shows 9:15, what time is seen in a mirror placed beside it?',
    questionBn: 'দেয়াল ঘড়িতে ৯:১৫ বাজলে, পাশে রাখা আয়নায় কত সময় দেখা যাবে?',
    optionsEn: ['3:45', '2:45', '2:15', '3:15'],
    optionsBn: ['৩:৪৫', '২:৪৫', '২:১৫', '৩:১৫'],
    correctIndex: 1,
    explanationEn:
      'Mirror Time Shortcut: 11:60 − 9:15 = 2:45.',
    explanationBn:
      'আয়নার সময়ের শর্টকাট: ১১:৬০ − ৯:১৫ = ২:৪৫।',
  },
  {
    id: 'rsn-37',
    subject: 'reasoning',
    difficulty: 'hard',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'Using the standard clock formula, what is the water image time of 4:20?',
    questionBn: 'ঘড়িতে ৪:২০ বাজলে, জলে তার প্রতিবিম্বে (Water Image) কত সময় দেখাবে?',
    optionsEn: ['2:10', '1:10', '2:40', '8:10'],
    optionsBn: ['২:১০', '১:১০', '২:৪০', '৮:১০'],
    correctIndex: 0,
    explanationEn:
      'Water Image Time Shortcut: Subtract from 18:30 ⇒ 18:30 − 4:20 = 14:10, which is 2:10 on a 12-hour clock.',
    explanationBn:
      'জল-প্রতিবিম্বের শর্টকাট: ১৮:৩০ থেকে বিয়োগ করুন ⇒ ১৮:৩০ − ৪:২০ = ১৪:১০ অর্থাৎ ২:১০।',
  },
  {
    id: 'rsn-38',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'What is the smaller angle between the hour and minute hands of a clock at 8:30?',
    questionBn: 'ঘড়িতে ৮:৩০ বাজলে ঘণ্টার কাঁটা ও মিনিটের কাঁটার মধ্যবর্তী ক্ষুদ্রতম কোণ কত ডিগ্রি?',
    optionsEn: ['60°', '75°', '90°', '85°'],
    optionsBn: ['৬০°', '৭৫°', '৯০°', '৮৫°'],
    correctIndex: 1,
    explanationEn:
      'Formula: |30H − 5.5M| = |30(8) − 5.5(30)| = |240 − 165| = 75°.',
    explanationBn:
      'সূত্র: |30H − 5.5M| = |30(৮) − 5.5(৩০)| = |২৪০ − ১৬৫| = ৭৫°।',
  },
  {
    id: 'rsn-39',
    subject: 'reasoning',
    difficulty: 'hard',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'How many times are the hour and minute hands of a clock at right angles (90°) in 24 hours?',
    questionBn: '২৪ ঘণ্টায় ঘড়ির দুটি কাঁটা মোট কতবার সমকোণে (৯০°) অবস্থান করে?',
    optionsEn: ['22 times', '24 times', '44 times', '48 times'],
    optionsBn: ['২২ বার', '২৪ বার', '৪৪ বার', '৪৮ বার'],
    correctIndex: 2,
    explanationEn:
      'The hands form 90° angles 22 times in 12 hours, so in 24 hours they are at right angles 22 × 2 = 44 times.',
    explanationBn:
      '১২ ঘণ্টায় কাঁটা দুটি ২২ বার সমকোণে থাকে, তাই ২৪ ঘণ্টায় ২২ × ২ = ৪৪ বার সমকোণে অবস্থান করে।',
  },
  {
    id: 'rsn-40',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Which of the following years is NOT a leap year?',
    questionBn: 'নিচের কোন সালটি অধিবর্ষ (Leap Year) নয়?',
    optionsEn: ['1600', '1900', '2000', '2024'],
    optionsBn: ['১৬০০', '১৯০০', '২০০০', '২০২৪'],
    correctIndex: 1,
    explanationEn:
      'A century year must be divisible by 400 to be a leap year. 1900 ÷ 400 leaves a remainder, so 1900 is NOT a leap year.',
    explanationBn:
      'শতাব্দী বর্ষ অধিবর্ষ হতে হলে ৪০০ দিয়ে বিভাজ্য হতে হয়। ১৯০০ সংখ্যাটি ৪০০ দিয়ে বিভাজ্য নয়, তাই এটি অধিবর্ষ নয়।',
  },
  {
    id: 'rsn-41',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'If today is Wednesday, what day of the week will it be after 61 days?',
    questionBn: 'আজ বুধবার হলে, ৬১ দিন পর কী বার হবে?',
    optionsEn: ['Sunday', 'Monday', 'Tuesday', 'Saturday'],
    optionsBn: ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'শনিবার'],
    correctIndex: 1,
    explanationEn:
      'Divide 61 by 7: 61 = 7 × 8 + 5 (5 odd days). Wednesday + 5 days = Monday.',
    explanationBn:
      '৬১ কে ৭ দিয়ে ভাগ করলে ভাগশেষ ৫ (অড ডে = ৫)। বুধবার + ৫ দিন = সোমবার।',
  },
  {
    id: 'rsn-42',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'If 15 August 2024 was a Thursday, what day of the week was 15 August 2025?',
    questionBn: '১৫ আগস্ট ২০২৪ বৃহস্পতিবার হলে, ১৫ আগস্ট ২০২৫ কী বার ছিল?',
    optionsEn: ['Thursday', 'Friday', 'Saturday', 'Wednesday'],
    optionsBn: ['বৃহস্পতিবার', 'শুক্রবার', 'শনিবার', 'বুধবার'],
    correctIndex: 1,
    explanationEn:
      'From 15 Aug 2024 to 15 Aug 2025 there are 365 days (no Feb 29 falls in between) ⇒ 1 odd day ⇒ Thursday + 1 = Friday.',
    explanationBn:
      '১৫ আগস্ট ২০২৪ থেকে ১৫ আগস্ট ২০২৫ পর্যন্ত ৩৬৫ দিন (মাঝে ২৯ ফেব্রুয়ারি নেই) ⇒ ১ অড ডে ⇒ বৃহস্পতিবার + ১ = শুক্রবার।',
  },
  {
    id: 'rsn-43',
    subject: 'reasoning',
    difficulty: 'hard',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'Through what angle does the hour hand of a clock rotate in 40 minutes?',
    questionBn: '৪০ মিনিটে একটি ঘড়ির ঘণ্টার কাঁটা কত ডিগ্রি কোণ অতিক্রম করে?',
    optionsEn: ['15°', '20°', '25°', '30°'],
    optionsBn: ['১৫°', '২০°', '২৫°', '৩০°'],
    correctIndex: 1,
    explanationEn:
      'The hour hand moves 30° per hour = 0.5° per minute. In 40 minutes, it moves 40 × 0.5° = 20°.',
    explanationBn:
      'ঘণ্টার কাঁটা প্রতি মিনিটে ০.৫° ঘোরে। তাই ৪০ মিনিটে ঘোরে ৪০ × ০.৫° = ২০°।',
  },
  // --- Mirror / Water Image, Dice, Cube & Venn Logic (rsn-44 to rsn-50) ---
  {
    id: 'rsn-44',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'How many uppercase English alphabet letters look completely IDENTICAL in a vertical mirror?',
    questionBn: 'ইংরেজি বর্ণমালার কতটি বড় হাতের অক্ষর উল্লম্ব আয়নায় (Mirror Image) একদম অপরিবর্তিত দেখায়?',
    optionsEn: ['9', '10', '11', '12'],
    optionsBn: ['৯টি', '১০টি', '১১টি', '১২টি'],
    correctIndex: 2,
    explanationEn:
      'Exactly 11 capital letters have vertical mirror symmetry: A, H, I, M, O, T, U, V, W, X, Y.',
    explanationBn:
      'মোট ১১টি বড় হাতের অক্ষর আয়নায় অপরিবর্তিত থাকে: A, H, I, M, O, T, U, V, W, X, Y।',
  },
  {
    id: 'rsn-45',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Which of the following uppercase words looks completely UNCHANGED in a vertical mirror?',
    questionBn: 'নিচের কোন বড় হাতের ইংরেজি শব্দটি উল্লম্ব আয়নায় একদম অপরিবর্তিত দেখায়?',
    optionsEn: ['DOG', 'BAT', 'MOM', 'SUN'],
    optionsBn: ['DOG', 'BAT', 'MOM', 'SUN'],
    correctIndex: 2,
    explanationEn:
      'MOM is a palindrome and both M and O are vertically symmetric, so its vertical mirror image is also MOM.',
    explanationBn:
      'MOM শব্দটি উভয় দিক থেকে একই এবং M ও O অক্ষর দুটি আয়নায় অপরিবর্তিত থাকে, তাই এর প্রতিবিম্বও MOM হয়।',
  },
  {
    id: 'rsn-46',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'Which of the following uppercase letters looks IDENTICAL in a water image (horizontal reflection)?',
    questionBn: 'নিচের কোন বড় হাতের অক্ষরটি জলের প্রতিবিম্বে (Water Image) একদম অপরিবর্তিত থাকে?',
    optionsEn: ['A', 'H', 'M', 'T'],
    optionsBn: ['A', 'H', 'M', 'T'],
    correctIndex: 1,
    explanationEn:
      'Letters symmetric about the horizontal axis (B, C, D, E, H, I, K, O, X) remain unchanged in a water image. Among the options, only H qualifies.',
    explanationBn:
      'অনুভূমিক অক্ষে প্রতিসম অক্ষরগুলো (B, C, D, E, H, I, K, O, X) জল-প্রতিবিম্বে অপরিবর্তিত থাকে। বিকল্পগুলোর মধ্যে কেবল H সঠিক।',
  },
  {
    id: 'rsn-47',
    subject: 'reasoning',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'On a standard dice (where opposite faces always sum to 7), which number lies opposite to 2?',
    questionBn: 'একটি আদর্শ ছক্কায় (যার বিপরীত তলের যোগফল সর্বদা ৭), ২-এর বিপরীত তলে কোন সংখ্যা থাকবে?',
    optionsEn: ['3', '4', '5', '6'],
    optionsBn: ['৩', '৪', '৫', '৬'],
    correctIndex: 2,
    explanationEn:
      'In a standard dice, Opposite Pair Sum = 7. Therefore, opposite of 2 = 7 − 2 = 5.',
    explanationBn:
      'আদর্শ ছক্কায় দুটি বিপরীত তলের যোগফল ৭ হয়। তাই ২-এর বিপরীত = ৭ − ২ = ৫।',
  },
  {
    id: 'rsn-48',
    subject: 'reasoning',
    difficulty: 'hard',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'A 3 cm solid cube is painted red on all 6 faces and cut into 1 cm smaller cubes. How many smaller cubes have NO face painted?',
    questionBn: '৩ সেমি বাহুবিশিষ্ট একটি ঘনকের সব তল লাল রঙ করে ১ সেমি ছোট ঘনকে কাটা হলো। কটি ছোট ঘনকের কোনো তলেই রঙ থাকবে না?',
    optionsEn: ['0', '1', '6', '8'],
    optionsBn: ['০টি', '১টি', '৬টি', '৮টি'],
    correctIndex: 1,
    explanationEn:
      'Shortcut Formula for unpainted inner cubes: (n − 2)³ = (3 − 2)³ = 1³ = 1 cube (right at the center).',
    explanationBn:
      'রঙহীন ভেতরের ঘনকের শর্টকাট সূত্র: (n − 2)³ = (৩ − ২)³ = ১টি (ঠিক মাঝখানের ঘনকটি)।',
  },
  {
    id: 'rsn-49',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'A painted 4×4×4 cube is cut into 64 unit cubes. How many small cubes have exactly 3 faces painted?',
    questionBn: 'রঙ করা ৪×৪×৪ ঘনককে ৬৪টি ছোট ঘনকে কাটা হলে, কটি ছোট ঘনকের ঠিক ৩টি তল রঙ করা থাকবে?',
    optionsEn: ['4', '8', '12', '16'],
    optionsBn: ['৪টি', '৮টি', '১২টি', '১৬টি'],
    correctIndex: 1,
    explanationEn:
      'For any cube of size n ≥ 2 cut into unit cubes, only the 8 corner cubes have exactly 3 faces painted. The answer is always 8.',
    explanationBn:
      'যেকোনো বড় ঘনকের (n ≥ ২) কেবল ৮টি কোণার ঘনকের ৩টি তল রঙ করা থাকে। তাই উত্তর সর্বদা ৮।',
  },
  {
    id: 'rsn-50',
    subject: 'reasoning',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Which Venn diagram logic accurately represents the relationship between "Men", "Fathers", and "Doctors"?',
    questionBn: '"পুরুষ", "পিতা" ও "ডাক্তার"-এর মধ্যে সঠিক ভেন চিত্র (Venn Diagram) সম্পর্ক কোনটি?',
    optionsEn: [
      'Three completely separate circles',
      'All Fathers inside Men; Doctors overlapping both',
      'All Doctors inside Fathers; Fathers inside Men',
      'All Men inside Doctors; Fathers separate',
    ],
    optionsBn: [
      'তিনটি সম্পূর্ণ আলাদা বৃত্ত',
      'সব পিতা পুরুষের ভেতরে; ডাক্তার উভয়ের সাথে আংশিক যুক্ত',
      'সব ডাক্তার পিতার ভেতরে; পিতা পুরুষের ভেতরে',
      'সব পুরুষ ডাক্তারের ভেতরে; পিতা আলাদা',
    ],
    correctIndex: 1,
    explanationEn:
      'Every Father is necessarily a Man (Fathers ⊂ Men), while some Doctors are Men/Fathers and some Doctors are women.',
    explanationBn:
      'প্রত্যেক পিতাই পুরুষ (পিতা ⊂ পুরুষ), আর কিছু ডাক্তার পুরুষ বা পিতা হতে পারেন এবং কিছু ডাক্তার মহিলা হতে পারেন।',
  },

  // -------------------- CURATED ARITHMETIC SHORTCUTS --------------------
  {
    id: 'mth-01',
    subject: 'math',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'What is the sum of the first 20 natural numbers (1 + 2 + ... + 20)?',
    questionBn: 'প্রথম ২০টি স্বাভাবিক সংখ্যার (১ + ২ + ... + ২০) যোগফল কত?',
    optionsEn: ['190', '200', '210', '220'],
    optionsBn: ['১৯০', '২০০', '২১০', '২২০'],
    correctIndex: 2,
    explanationEn:
      'Shortcut Formula: n(n + 1) / 2 = (20 × 21) / 2 = 10 × 21 = 210.',
    explanationBn:
      'শর্টকাট সূত্র: n(n + 1) / 2 = (২০ × ২১) / ২ = ১০ × ২১ = ২১০।',
  },
  {
    id: 'mth-02',
    subject: 'math',
    difficulty: 'basic',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Find the smallest prime number.',
    questionBn: 'সবচেয়ে ছোট মৌলিক সংখ্যা (Smallest Prime Number) কোনটি?',
    optionsEn: ['0', '1', '2', '3'],
    optionsBn: ['০', '১', '২', '৩'],
    correctIndex: 2,
    explanationEn:
      '2 is the smallest prime number and the ONLY even prime number. 1 is neither prime nor composite.',
    explanationBn:
      '২ হলো সবচেয়ে ছোট এবং একমাত্র জোড় মৌলিক সংখ্যা। ১ মৌলিক বা যৌগিক কোনোটিই নয়।',
  },
  {
    id: 'mth-03',
    subject: 'math',
    difficulty: 'moderate',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'If the price of an item is increased by 20% and then decreased by 20%, what is the net change?',
    questionBn: 'কোনো দ্রব্যের দাম প্রথমে ২০% বাড়িয়ে পরে ২০% কমানো হলে, মোট কত শতাংশ পরিবর্তন হবে?',
    optionsEn: ['No change (0%)', '4% Increase', '4% Decrease', '2% Decrease'],
    optionsBn: ['কোনো পরিবর্তন নয় (০%)', '৪% বৃদ্ধি', '৪% হ্রাস', '২% হ্রাস'],
    correctIndex: 2,
    explanationEn:
      'Shortcut for equal +x% and −x%: Always a loss of (x² / 100)% = (20² / 100)% = 4% Decrease.',
    explanationBn:
      'সমান +x% বৃদ্ধি ও −x% হ্রাসের শর্টকাট: সর্বদা (x² / ১০০)% ক্ষতি হয় = (২০² / ১০০)% = ৪% হ্রাস।',
  },
  {
    id: 'mth-04',
    subject: 'math',
    difficulty: 'basic',
    exams: ['agniveer-gd', 'ssc-gd', 'kp', 'wbp'],
    questionEn: 'What is the value of √625 + √144?',
    questionBn: '√৬২৫ + √১৪৪ এর মান কত?',
    optionsEn: ['35', '37', '39', '41'],
    optionsBn: ['৩৫', '৩৭', '৩৯', '৪১'],
    correctIndex: 1,
    explanationEn:
      '√625 = 25 and √144 = 12. Therefore, 25 + 12 = 37.',
    explanationBn:
      '√৬২৫ = ২৫ এবং √১৪৪ = ১২। সুতরাং, ২৫ + ১২ = ৩৭।',
  },
  {
    id: 'mth-05',
    subject: 'math',
    difficulty: 'hard',
    exams: ['ssc-gd', 'kp', 'wbp'],
    questionEn: 'If a boat travels 14 km/h in still water and the stream speed is 2 km/h, how long will it take to go 48 km downstream?',
    questionBn: 'স্থির জলে নৌকার বেগ ১৪ কিমি/ঘণ্টা এবং স্রোতের বেগ ২ কিমি/ঘণ্টা হলে, স্রোতের অনুকূলে ৪৮ কিমি যেতে কত সময় লাগবে?',
    optionsEn: ['2 hours', '3 hours', '4 hours', '3.5 hours'],
    optionsBn: ['২ ঘণ্টা', '৩ ঘণ্টা', '৪ ঘণ্টা', '৩.৫ ঘণ্টা'],
    correctIndex: 1,
    explanationEn:
      'Downstream speed = Boat + Stream = 14 + 2 = 16 km/h. Time = Distance ÷ Speed = 48 ÷ 16 = 3 hours.',
    explanationBn:
      'স্রোতের অনুকূলে বেগ = নৌকা + স্রোত = ১৪ + ২ = ১৬ কিমি/ঘণ্টা। সময় = দূরত্ব ÷ বেগ = ৪৮ ÷ ১৬ = ৩ ঘণ্টা।',
  },
  {
    id: 'mth-06',
    subject: 'math',
    difficulty: 'hard',
    exams: ['ssc-gd', 'kp', 'wbp', 'agniveer-gd'],
    questionEn: 'Find the Compound Interest on ₹2,000 for 2 years at 10% per annum compounded annually.',
    questionBn: 'বার্ষিক ১০% চক্রবৃদ্ধি সুদের হারে ₹২,০০০ টাকার ২ বছরের চক্রবৃদ্ধি সুদ কত হবে?',
    optionsEn: ['₹400', '₹420', '₹440', '₹450'],
    optionsBn: ['₹৪০০', '₹৪২০', '₹৪৪০', '₹৪৫০'],
    correctIndex: 1,
    explanationEn:
      '2-Year CI Shortcut: Effective Rate = 10 + 10 + (10×10)/100 = 21%. So CI = 21% of 2000 = ₹420.',
    explanationBn:
      '২ বছরের চক্রবৃদ্ধি সুদের শর্টকাট: কার্যকর হার = ১০ + ১০ + (১০×১০)/১০০ = ২১%। তাই সুদ = ২০০০-এর ২১% = ₹৪২০।',
  },
];

/* ============================================================================
 * DYNAMIC LEVEL-SCALING PROCEDURAL MATH & REASONING GENERATORS
 * ============================================================================ */

function buildDistractors(
  rng: SeededRandom,
  answer: number,
  deltas: number[],
  suffix = ''
): {
  options: [string, string, string, string];
  correctIndex: number;
} {
  const unique = new Set<number>([answer]);
  for (const d of rng.shuffle(deltas)) {
    if (unique.size >= 4) break;
    const candidate = answer + d;
    if (candidate > 0 && candidate !== answer) {
      unique.add(candidate);
    }
  }
  let bump = 1;
  while (unique.size < 4) {
    const candidate = answer + bump * 2;
    if (!unique.has(candidate)) unique.add(candidate);
    bump += 1;
  }
  const ordered = rng.shuffle(Array.from(unique));
  const correctIndex = ordered.indexOf(answer);
  return {
    options: [
      `${ordered[0]}${suffix}`,
      `${ordered[1]}${suffix}`,
      `${ordered[2]}${suffix}`,
      `${ordered[3]}${suffix}`,
    ],
    correctIndex,
  };
}

function buildStringDistractors(
  rng: SeededRandom,
  answer: string,
  candidates: string[]
): {
  options: [string, string, string, string];
  correctIndex: number;
} {
  const unique = new Set<string>([answer]);
  for (const c of rng.shuffle(candidates)) {
    if (unique.size >= 4) break;
    if (c && c !== answer) unique.add(c);
  }
  let bump = 1;
  while (unique.size < 4) {
    const mutated =
      answer.length > 0
        ? answer.slice(0, -1) +
          String.fromCharCode(((answer.charCodeAt(answer.length - 1) - 65 + bump + 26) % 26) + 65)
        : `X${bump}`;
    if (mutated !== answer) unique.add(mutated);
    bump += 1;
  }
  const ordered = rng.shuffle(Array.from(unique)) as [string, string, string, string];
  return {
    options: ordered,
    correctIndex: ordered.indexOf(answer),
  };
}

function generateProceduralMathQuestions(
  rng: SeededRandom,
  count: number,
  difficulty: ExamDifficulty,
  excludedSignatures: Set<string>
): ExamQuestion[] {
  const out: ExamQuestion[] = [];
  const localSigs = new Set<string>();
  const allExams: Exclude<ExamTargetId, 'all'>[] = ['ssc-gd', 'agniveer-gd', 'kp', 'wbp'];
  const topicOrder = rng.shuffle([0, 1, 2, 3, 4, 5]);

  for (let slot = 0; slot < count; slot++) {
    const kind = topicOrder[slot % topicOrder.length];
    let created: ExamQuestion | null = null;

    for (let attempt = 0; attempt < 12; attempt++) {
      let q: Omit<ExamQuestion, 'id'>;

      if (kind === 0) {
        if (difficulty === 'hard') {
          const base = rng.pick([400, 500, 600, 800, 1000, 1200, 1500, 2000]);
          const p1 = rng.pick([10, 20, 25]);
          const p2 = rng.pick([10, 20]);
          const after1 = base + (base * p1) / 100;
          const ans = after1 - (after1 * p2) / 100;
          const d = buildDistractors(rng, ans, [-40, -20, 20, 40, 60]);
          q = {
            subject: 'math',
            difficulty: 'hard',
            exams: allExams,
            questionEn: `A price of ₹${base} is first increased by ${p1}% and then discounted by ${p2}%. What is the final price?`,
            questionBn: `₹${base} মূল্যের একটি জিনিসের দাম প্রথমে ${p1}% বাড়িয়ে পরে ${p2}% ছাড় দেওয়া হলে চূড়ান্ত দাম কত হবে?`,
            optionsEn: d.options.map((v) => `₹${v}`) as [string, string, string, string],
            optionsBn: d.options.map((v) => `₹${v}`) as [string, string, string, string],
            correctIndex: d.correctIndex,
            explanationEn: `Step 1: +${p1}% of ${base} → ₹${after1}. Step 2: −${p2}% of ${after1} → ₹${ans}.`,
            explanationBn: `ধাপ ১: ${base}-এ +${p1}% যোগ করলে ₹${after1}। ধাপ ২: ${after1}-এ ${p2}% ছাড় দিলে ₹${ans}।`,
          };
        } else {
          const pct =
            difficulty === 'moderate'
              ? rng.pick([15, 35, 45, 55, 65, 75])
              : rng.pick([10, 20, 25, 30, 40, 50]);
          const base = rng.pick([120, 160, 200, 240, 280, 320, 360, 440, 520, 600, 720, 800, 960]);
          const ans = (pct * base) / 100;
          const d = buildDistractors(rng, ans, [-20, -10, 10, 15, 20, 30]);
          q = {
            subject: 'math',
            difficulty,
            exams: allExams,
            questionEn: `Find the value of ${pct}% of ${base}.`,
            questionBn: `${base}-এর ${pct}% এর মান কত?`,
            optionsEn: d.options,
            optionsBn: d.options,
            correctIndex: d.correctIndex,
            explanationEn: `Shortcut: (${pct} × ${base}) ÷ 100 = ${pct * base} ÷ 100 = ${ans}.`,
            explanationBn: `শর্টকাট: (${pct} × ${base}) ÷ ১০০ = ${pct * base} ÷ ১০০ = ${ans}।`,
          };
        }
      } else if (kind === 1) {
        if (difficulty === 'hard') {
          const cp = rng.pick([400, 500, 600, 800, 1000, 1200, 1400]);
          const profitPct = rng.pick([15, 20, 25, 30]);
          const sp = cp + (cp * profitPct) / 100;
          const d = buildDistractors(rng, cp, [-100, -50, 50, 100, 150]);
          const opts = d.options.map((v) => `₹${v}`) as [string, string, string, string];
          q = {
            subject: 'math',
            difficulty: 'hard',
            exams: allExams,
            questionEn: `By selling an item for ₹${sp}, a shopkeeper earns a ${profitPct}% profit. Find the Cost Price (CP).`,
            questionBn: `একটি দ্রব্য ₹${sp}-এ বিক্রি করে এক বিক্রেতার ${profitPct}% লাভ হয়। দ্রব্যটির ক্রয়মূল্য (CP) কত?`,
            optionsEn: opts,
            optionsBn: opts,
            correctIndex: d.correctIndex,
            explanationEn: `Shortcut: CP = (SP × 100) / (100 + Profit%) = (${sp} × 100) / ${100 + profitPct} = ₹${cp}.`,
            explanationBn: `শর্টকাট: ক্রয়মূল্য = (বিক্রয়মূল্য × ১০০) / (১০০ + লাভ%) = (${sp} × ১০০) / ${100 + profitPct} = ₹${cp}।`,
          };
        } else {
          const cp = rng.pick([200, 250, 300, 400, 500, 600, 800, 1000]);
          const profitPct = rng.pick([10, 15, 20, 25, 30, 40]);
          const sp = cp + (cp * profitPct) / 100;
          const d = buildDistractors(rng, profitPct, [-5, 5, 10, -10, 15], '%');
          q = {
            subject: 'math',
            difficulty,
            exams: allExams,
            questionEn: `An article bought for ₹${cp} is sold for ₹${sp}. What is the profit percentage?`,
            questionBn: `একটি দ্রব্য ₹${cp}-এ কিনে ₹${sp}-এ বিক্রি করলে শতকরা লাভ কত হবে?`,
            optionsEn: d.options,
            optionsBn: d.options,
            correctIndex: d.correctIndex,
            explanationEn: `Profit = ${sp} − ${cp} = ₹${sp - cp}. Profit % = (${sp - cp} / ${cp}) × 100 = ${profitPct}%.`,
            explanationBn: `লাভ = ${sp} − ${cp} = ₹${sp - cp}। শতকরা লাভ = (${sp - cp} ÷ ${cp}) × ১০০ = ${profitPct}%।`,
          };
        }
      } else if (kind === 2) {
        if (difficulty === 'hard') {
          const p = rng.pick([1000, 2000, 3000, 4000, 5000, 6000, 8000]);
          const r = rng.pick([10, 20]);
          const eff = r * 2 + (r * r) / 100;
          const ci = (p * eff) / 100;
          const d = buildDistractors(rng, ci, [-60, -40, 40, 60, 100]);
          const opts = d.options.map((v) => `₹${v}`) as [string, string, string, string];
          q = {
            subject: 'math',
            difficulty: 'hard',
            exams: allExams,
            questionEn: `Find the Compound Interest on ₹${p} at ${r}% per annum for 2 years.`,
            questionBn: `বার্ষিক ${r}% হারে ₹${p} টাকার ২ বছরের চক্রবৃদ্ধি সুদ কত হবে?`,
            optionsEn: opts,
            optionsBn: opts,
            correctIndex: d.correctIndex,
            explanationEn: `2-Year CI Effective Rate = ${r} + ${r} + (${r}×${r})/100 = ${eff}%. CI = ${eff}% of ${p} = ₹${ci}.`,
            explanationBn: `২ বছরের কার্যকর হার = ${r} + ${r} + (${r}×${r})/১০০ = ${eff}%। সুদ = ${p}-এর ${eff}% = ₹${ci}।`,
          };
        } else {
          const p = rng.pick([1000, 1500, 2000, 2500, 3000, 4000, 5000, 6000]);
          const r = rng.pick([4, 5, 6, 8, 10, 12]);
          const t = difficulty === 'moderate' ? rng.pick([3, 4, 5]) : rng.pick([2, 3, 4]);
          const si = (p * r * t) / 100;
          const d = buildDistractors(rng, si, [-100, -50, 50, 100, 150, 200]);
          const opts = d.options.map((v) => `₹${v}`) as [string, string, string, string];
          q = {
            subject: 'math',
            difficulty,
            exams: allExams,
            questionEn: `Find the Simple Interest on ₹${p} at ${r}% per annum for ${t} years.`,
            questionBn: `বার্ষিক ${r}% সরল সুদের হারে ₹${p}-এর ${t} বছরের সুদ কত হবে?`,
            optionsEn: opts,
            optionsBn: opts,
            correctIndex: d.correctIndex,
            explanationEn: `Formula: SI = (P × R × T) / 100 = (${p} × ${r} × ${t}) / 100 = ₹${si}.`,
            explanationBn: `সূত্র: সরল সুদ = (P × R × T) / ১০০ = (${p} × ${r} × ${t}) / ১০০ = ₹${si}।`,
          };
        }
      } else if (kind === 3) {
        const kmh = rng.pick([36, 54, 72, 90, 108]);
        const mps = (kmh * 5) / 18;
        const trainLen = rng.pick([120, 150, 180, 200]);
        const secsMod = rng.pick([14, 16, 18, 20, 24]);
        const platformLen = mps * secsMod - trainLen;
        if ((difficulty === 'hard' || difficulty === 'moderate') && platformLen >= 60) {
          const d = buildDistractors(rng, platformLen, [-40, -20, 20, 40, 60]);
          q = {
            subject: 'math',
            difficulty,
            exams: allExams,
            questionEn: `A ${trainLen} m long train running at ${kmh} km/h crosses a platform in ${secsMod} seconds. Find the length of the platform.`,
            questionBn: `${trainLen} মিটার দীর্ঘ একটি ট্রেন ঘণ্টায় ${kmh} কিমি বেগে ${secsMod} সেকেন্ডে একটি প্ল্যাটফর্ম অতিক্রম করে। প্ল্যাটফর্মের দৈর্ঘ্য কত?`,
            optionsEn: d.options.map((v) => `${v} m`) as [string, string, string, string],
            optionsBn: d.options.map((v) => `${v} মিটার`) as [string, string, string, string],
            correctIndex: d.correctIndex,
            explanationEn: `Speed = ${kmh} × 5/18 = ${mps} m/s. Total Distance = ${mps} × ${secsMod} = ${mps * secsMod} m. Platform = ${mps * secsMod} − ${trainLen} = ${platformLen} m.`,
            explanationBn: `বেগ = ${kmh} × ৫/১৮ = ${mps} মি/সে। মোট দূরত্ব = ${mps} × ${secsMod} = ${mps * secsMod} মিটার। প্ল্যাটফর্ম = ${mps * secsMod} − ${trainLen} = ${platformLen} মিটার।`,
          };
        } else {
          const secs = rng.pick([6, 8, 10, 12, 15, 18]);
          const length = mps * secs;
          const d = buildDistractors(rng, length, [-30, -20, 20, 30, 40, 50]);
          q = {
            subject: 'math',
            difficulty: 'basic',
            exams: allExams,
            questionEn: `A train running at ${kmh} km/h crosses an electric pole in ${secs} seconds. What is the length of the train?`,
            questionBn: `ঘণ্টায় ${kmh} কিমি বেগে ধাবমান একটি ট্রেন ${secs} সেকেন্ডে একটি ইলেকট্রিক পোস্ট অতিক্রম করে। ট্রেনটির দৈর্ঘ্য কত?`,
            optionsEn: d.options.map((v) => `${v} m`) as [string, string, string, string],
            optionsBn: d.options.map((v) => `${v} মিটার`) as [string, string, string, string],
            correctIndex: d.correctIndex,
            explanationEn: `Shortcut: ${kmh} km/h = ${kmh} × (5/18) = ${mps} m/s. Length = Speed × Time = ${mps} × ${secs} = ${length} m.`,
            explanationBn: `শর্টকাট: ${kmh} কিমি/ঘণ্টা = ${kmh} × (৫/১৮) = ${mps} মি/সে। দৈর্ঘ্য = বেগ × সময় = ${mps} × ${secs} = ${length} মিটার।`,
          };
        }
      } else if (kind === 4) {
        const pairs: Array<[number, number, number]> =
          difficulty === 'hard'
            ? [
                [15, 30, 10],
                [18, 36, 12],
                [24, 40, 15],
                [20, 30, 12],
                [12, 36, 9],
                [21, 28, 12],
                [30, 60, 20],
              ]
            : [
                [10, 15, 6],
                [12, 24, 8],
                [6, 12, 4],
                [15, 30, 10],
                [12, 36, 9],
                [20, 30, 12],
              ];
        const [a, b, together] = rng.pick(pairs);
        const d = buildDistractors(rng, together, [-2, -1, 1, 2, 3, 4]);
        q = {
          subject: 'math',
          difficulty,
          exams: allExams,
          questionEn: `A can complete a work in ${a} days and B can complete it in ${b} days. In how many days can A and B finish it together?`,
          questionBn: `A একটি কাজ ${a} দিনে এবং B ওই কাজটি ${b} দিনে করতে পারে। দুজনে একত্রে কাজটি কত দিনে শেষ করবে?`,
          optionsEn: d.options.map((v) => `${v} days`) as [string, string, string, string],
          optionsBn: d.options.map((v) => `${v} দিন`) as [string, string, string, string],
          correctIndex: d.correctIndex,
          explanationEn: `Shortcut Formula: (A × B) / (A + B) = (${a} × ${b}) / (${a} + ${b}) = ${a * b} / ${a + b} = ${together} days.`,
          explanationBn: `শর্টকাট সূত্র: (A × B) / (A + B) = (${a} × ${b}) / (${a} + ${b}) = ${a * b} / ${a + b} = ${together} দিন।`,
        };
      } else {
        const a = rng.pick([2, 3, 4, 5, 6]);
        const b = rng.pick([3, 5, 7, 8]);
        const unit =
          difficulty === 'hard'
            ? rng.pick([75, 95, 115, 125, 140, 160])
            : rng.pick([40, 50, 60, 80, 100, 120]);
        const total = (a + b) * unit;
        const diffOrLarge =
          difficulty === 'hard' ? Math.abs(b - a) * unit || unit : Math.max(a, b) * unit;
        const askDiff = difficulty === 'hard' && a !== b;
        const d = buildDistractors(rng, diffOrLarge, [-unit, unit, -40, 40, 80]);
        const opts = d.options.map((v) => `₹${v}`) as [string, string, string, string];
        q = {
          subject: 'math',
          difficulty,
          exams: allExams,
          questionEn: askDiff
            ? `₹${total} is divided between Ram and Shyam in the ratio ${a} : ${b}. What is the difference between their shares?`
            : `₹${total} is divided between Ram and Shyam in the ratio ${a} : ${b}. What is the larger share?`,
          questionBn: askDiff
            ? `₹${total} রাম ও শ্যামের মধ্যে ${a} : ${b} অনুপাতে ভাগ করা হলে, তাদের দুজনের ভাগের পার্থক্য কত টাকা?`
            : `₹${total} রাম ও শ্যামের মধ্যে ${a} : ${b} অনুপাতে ভাগ করা হলে, বড় ভাগটি কত টাকা হবে?`,
          optionsEn: opts,
          optionsBn: opts,
          correctIndex: d.correctIndex,
          explanationEn: askDiff
            ? `Total parts = ${a + b}. 1 part = ${total} ÷ ${a + b} = ₹${unit}. Difference = |${a} − ${b}| × ${unit} = ₹${diffOrLarge}.`
            : `Total parts = ${a + b}. 1 part = ${total} ÷ ${a + b} = ₹${unit}. Larger share = ${Math.max(a, b)} × ${unit} = ₹${diffOrLarge}.`,
          explanationBn: askDiff
            ? `মোট ভাগ = ${a + b}। ১ ভাগ = ${total} ÷ ${a + b} = ₹${unit}। পার্থক্য = |${a} − ${b}| × ${unit} = ₹${diffOrLarge}।`
            : `মোট ভাগ = ${a + b}। ১ ভাগ = ${total} ÷ ${a + b} = ₹${unit}। বড় ভাগ = ${Math.max(a, b)} × ${unit} = ₹${diffOrLarge}।`,
        };
      }

      const sig = `proc-math-h-${hashQuestionSignature(q.questionEn)}`;
      if (!localSigs.has(sig) && (!excludedSignatures.has(sig) || attempt >= 9)) {
        localSigs.add(sig);
        created = { id: sig, ...q };
        break;
      }
    }

    if (created) out.push(created);
  }

  return out;
}

/* ============================================================================
 * 6 PROCEDURAL DYNAMIC REASONING GENERATORS (INFINITE UNIQUE QUESTIONS)
 * 1. Number Series
 * 2. Letter Series & Alphabet Analogy
 * 3. Coding-Decoding (60+ Indian/English Words & Dynamic Ciphers)
 * 4. Direction & Distance (Turns + Pythagoras Shortest Distance)
 * 5. Blood Relations & Order/Ranking
 * 6. Mathematical Operations / Symbol Substitution (Exact Integer BODMAS)
 * ============================================================================ */

const CODING_WORD_POOL: readonly string[] = [
  'BHARAT', 'BENGAL', 'GANGA', 'DELHI', 'MUMBAI', 'PATNA', 'RANCHI', 'JAIPUR', 'INDORE', 'SURAT',
  'SOLDIER', 'POLICE', 'ARMY', 'TIGER', 'LOTUS', 'MANGO', 'RIVER', 'TRAIN', 'METRO', 'BRAVE',
  'FORCE', 'GUARD', 'BADGE', 'MEDAL', 'SWORD', 'SHIELD', 'EAGLE', 'FALCON', 'COBRA', 'DELTA',
  'ALPHA', 'RADAR', 'LASER', 'ORBIT', 'SPACE', 'ROCKET', 'PLANET', 'SILVER', 'GOLDEN', 'COPPER',
  'BRIGHT', 'STRONG', 'LEADER', 'MASTER', 'WINTER', 'SUMMER', 'FOREST', 'VALLEY', 'BRIDGE', 'TEMPLE',
  'SCHOOL', 'MARKET', 'GARDEN', 'DOCTOR', 'PILOT', 'DRIVER', 'WRITER', 'SINGER', 'PLAYER', 'VICTOR',
  'HONOR', 'GLORY', 'POWER', 'SPARK', 'FLAME', 'STORM',
];

const COMPASS_DIRS = [
  { en: 'North', bn: 'উত্তর' },
  { en: 'East', bn: 'পূর্ব' },
  { en: 'South', bn: 'দক্ষিণ' },
  { en: 'West', bn: 'পশ্চিম' },
] as const;

const PYTHAGORAS_TRIPLES: ReadonlyArray<readonly [number, number, number]> = [
  [3, 4, 5],
  [4, 3, 5],
  [6, 8, 10],
  [8, 6, 10],
  [5, 12, 13],
  [12, 5, 13],
  [9, 12, 15],
  [12, 9, 15],
  [8, 15, 17],
  [15, 8, 17],
  [7, 24, 25],
  [24, 7, 25],
  [10, 24, 26],
  [12, 16, 20],
  [15, 20, 25],
];

const MALE_NAMES: ReadonlyArray<{ en: string; bn: string }> = [
  { en: 'Aarav', bn: 'আরভ' },
  { en: 'Rahul', bn: 'রাহুল' },
  { en: 'Amit', bn: 'অমিত' },
  { en: 'Suman', bn: 'সুমন' },
  { en: 'Vikram', bn: 'বিক্রম' },
  { en: 'Rohit', bn: 'রোহিত' },
  { en: 'Arjun', bn: 'অর্জুন' },
  { en: 'Subham', bn: 'শুভম' },
  { en: 'Souvik', bn: 'সৌভিক' },
  { en: 'Deepak', bn: 'দীপক' },
  { en: 'Rakesh', bn: 'রাকেশ' },
  { en: 'Ankit', bn: 'অঙ্কিত' },
];

const FEMALE_NAMES: ReadonlyArray<{ en: string; bn: string }> = [
  { en: 'Riya', bn: 'রিয়া' },
  { en: 'Priya', bn: 'প্রিয়া' },
  { en: 'Neha', bn: 'নেহা' },
  { en: 'Pooja', bn: 'পূজা' },
  { en: 'Ananya', bn: 'অনন্যা' },
  { en: 'Sneha', bn: 'স্নেহা' },
  { en: 'Kavita', bn: 'কবিতা' },
  { en: 'Moumita', bn: 'মৌমিতা' },
  { en: 'Tanvi', bn: 'তানভি' },
  { en: 'Ishita', bn: 'ঈশিতা' },
  { en: 'Swati', bn: 'স্বাতী' },
  { en: 'Rina', bn: 'রীনা' },
];

function shiftLetter(ch: string, delta: number): string {
  const idx = ch.charCodeAt(0) - 65;
  return String.fromCharCode((((idx + delta) % 26) + 26) % 26 + 65);
}

function oppositeLetter(ch: string): string {
  const idx = ch.charCodeAt(0) - 65;
  return String.fromCharCode(90 - idx);
}

function letterAt(idx: number): string {
  return String.fromCharCode((((idx % 26) + 26) % 26) + 65);
}

// Topic 1: Number Series (Arithmetic, Geometric, Square/Cube diff, Alternating, Prime-gap)
function buildDynamicNumberSeries(
  rng: SeededRandom,
  difficulty: ExamDifficulty,
  allExams: Exclude<ExamTargetId, 'all'>[]
): Omit<ExamQuestion, 'id'> {
  const subType = rng.int(0, 4);

  if (subType === 0) {
    // Arithmetic or increasing-difference progression
    const start = rng.int(4, 38);
    const baseDiff = rng.int(3, 13);
    const inc =
      difficulty === 'basic'
        ? rng.pick([0, 1, 2])
        : difficulty === 'moderate'
          ? rng.pick([2, 3, 4])
          : rng.pick([3, 4, 5, 6]);
    const seq = [start];
    let diff = baseDiff;
    for (let k = 0; k < 4; k++) {
      seq.push(seq[seq.length - 1] + diff);
      diff += inc;
    }
    const nextVal = seq[seq.length - 1] + diff;
    const d = buildDistractors(rng, nextVal, [-6, -3, -2, 2, 3, 5, 7]);
    const diffsShown = [baseDiff, baseDiff + inc, baseDiff + inc * 2, baseDiff + inc * 3, diff];
    return {
      subject: 'reasoning',
      difficulty,
      exams: allExams,
      questionEn: `Find the next number in the series: ${seq.join(', ')}, ?`,
      questionBn: `সংখ্যা শ্রেণিটির পরবর্তী পদ নির্ণয় করুন: ${seq.join(', ')}, ?`,
      optionsEn: d.options,
      optionsBn: d.options,
      correctIndex: d.correctIndex,
      explanationEn:
        inc === 0
          ? `Arithmetic progression with constant step +${baseDiff}. Next term = ${seq[4]} + ${baseDiff} = ${nextVal}.`
          : `Step differences increase by +${inc} each time (${diffsShown.map((x) => `+${x}`).join(', ')}). Next = ${seq[4]} + ${diff} = ${nextVal}.`,
      explanationBn:
        inc === 0
          ? `সমান্তর প্রগতি, প্রতি ধাপে +${baseDiff} যোগ হচ্ছে। পরবর্তী পদ = ${seq[4]} + ${baseDiff} = ${nextVal}।`
          : `প্রতি ধাপে পার্থক্য +${inc} করে বাড়ছে (${diffsShown.map((x) => `+${x}`).join(', ')})। পরবর্তী পদ = ${seq[4]} + ${diff} = ${nextVal}।`,
    };
  }

  if (subType === 1) {
    // Geometric or Multiply + offset (×2+k / ×3-k)
    const mult = difficulty === 'basic' ? 2 : rng.pick([2, 3]);
    const start = mult === 3 ? rng.int(2, 4) : rng.int(2, 7);
    const offset =
      difficulty === 'basic'
        ? rng.pick([0, 1, 2])
        : mult === 3
          ? rng.pick([1, 2, -1])
          : rng.pick([1, 2, 3, -1, -2]);
    const seq = [start];
    for (let k = 0; k < 3; k++) {
      seq.push(seq[seq.length - 1] * mult + offset);
    }
    const nextVal = seq[seq.length - 1] * mult + offset;
    const d = buildDistractors(rng, nextVal, [-8, -4, -2, 2, 4, 6, 10]);
    const opLabel = offset === 0 ? `× ${mult}` : offset > 0 ? `(× ${mult}) + ${offset}` : `(× ${mult}) − ${Math.abs(offset)}`;
    return {
      subject: 'reasoning',
      difficulty,
      exams: allExams,
      questionEn: `Complete the number series: ${seq.join(', ')}, ?`,
      questionBn: `সংখ্যা শ্রেণিটি সম্পূর্ণ করুন: ${seq.join(', ')}, ?`,
      optionsEn: d.options,
      optionsBn: d.options,
      correctIndex: d.correctIndex,
      explanationEn: `Each term follows the rule: Previous ${opLabel}. So ${seq[3]} × ${mult}${offset >= 0 ? ` + ${offset}` : ` − ${Math.abs(offset)}`} = ${nextVal}.`,
      explanationBn: `প্রতিটি পদের নিয়ম: পূর্ববর্তী সংখ্যা ${opLabel}। তাই ${seq[3]} × ${mult}${offset >= 0 ? ` + ${offset}` : ` − ${Math.abs(offset)}`} = ${nextVal}।`,
    };
  }

  if (subType === 2) {
    // Square or Cube difference series
    const useCube = difficulty === 'hard' && rng.next() < 0.45;
    if (useCube) {
      const start = rng.int(2, 16);
      const seq = [start];
      for (let n = 1; n <= 3; n++) {
        seq.push(seq[seq.length - 1] + n * n * n);
      }
      const nextVal = seq[seq.length - 1] + 64;
      const d = buildDistractors(rng, nextVal, [-12, -6, 6, 12, 16, -8]);
      return {
        subject: 'reasoning',
        difficulty: 'hard',
        exams: allExams,
        questionEn: `What comes next in the series: ${seq.join(', ')}, ?`,
        questionBn: `এই শ্রেণিটির পরবর্তী সংখ্যা কোনটি: ${seq.join(', ')}, ?`,
        optionsEn: d.options,
        optionsBn: d.options,
        correctIndex: d.correctIndex,
        explanationEn: `Differences are consecutive cubes: +1³ (+1), +2³ (+8), +3³ (+27), next +4³ (+64). So ${seq[3]} + 64 = ${nextVal}.`,
        explanationBn: `পার্থক্যগুলো ক্রমিক ঘনসংখ্যা: +১³ (+১), +২³ (+৮), +৩³ (+২৭), এরপর +৪³ (+৬৪)। তাই ${seq[3]} + ৬৪ = ${nextVal}।`,
      };
    }

    const start = rng.int(3, 25);
    const firstN = rng.pick([1, 2]);
    const seq = [start];
    for (let k = 0; k < 4; k++) {
      const n = firstN + k;
      seq.push(seq[seq.length - 1] + n * n);
    }
    const nextN = firstN + 4;
    const nextVal = seq[seq.length - 1] + nextN * nextN;
    const d = buildDistractors(rng, nextVal, [-7, -4, -2, 2, 4, 8]);
    return {
      subject: 'reasoning',
      difficulty,
      exams: allExams,
      questionEn: `Find the missing term in the series: ${seq.join(', ')}, ?`,
      questionBn: `সংখ্যা শ্রেণির লুপ্ত পদটি খুঁজুন: ${seq.join(', ')}, ?`,
      optionsEn: d.options,
      optionsBn: d.options,
      correctIndex: d.correctIndex,
      explanationEn: `Differences are consecutive squares: +${firstN}², +${firstN + 1}², +${firstN + 2}², +${firstN + 3}², next +${nextN}² (+${nextN * nextN}). So ${seq[4]} + ${nextN * nextN} = ${nextVal}.`,
      explanationBn: `পার্থক্যগুলো ক্রমিক বর্গসংখ্যা: +${firstN}², +${firstN + 1}², +${firstN + 2}², +${firstN + 3}², এরপর +${nextN}² (+${nextN * nextN})। তাই ${seq[4]} + ${nextN * nextN} = ${nextVal}।`,
    };
  }

  if (subType === 3) {
    // Alternating (+a, -b, +a, -b, +a)
    const start = rng.int(14, 48);
    const addA = rng.int(7, 17);
    const subB = rng.int(2, Math.max(3, addA - 3));
    const seq = [
      start,
      start + addA,
      start + addA - subB,
      start + 2 * addA - subB,
      start + 2 * addA - 2 * subB,
    ];
    const nextVal = seq[4] + addA;
    const d = buildDistractors(rng, nextVal, [-5, -3, -2, 2, 3, 5]);
    return {
      subject: 'reasoning',
      difficulty,
      exams: allExams,
      questionEn: `Find the next number in the alternating series: ${seq.join(', ')}, ?`,
      questionBn: `পরিবর্তনশীল সংখ্যা শ্রেণিটির পরবর্তী পদ কত: ${seq.join(', ')}, ?`,
      optionsEn: d.options,
      optionsBn: d.options,
      correctIndex: d.correctIndex,
      explanationEn: `Alternating pattern: +${addA}, −${subB}, +${addA}, −${subB}, +${addA}. Therefore ${seq[4]} + ${addA} = ${nextVal}.`,
      explanationBn: `পর্যায়ক্রমিক নিয়ম: +${addA}, −${subB}, +${addA}, −${subB}, +${addA}। তাই ${seq[4]} + ${addA} = ${nextVal}।`,
    };
  }

  // Sub-type 4: Prime-gap series (+2, +3, +5, +7, +11 or shifted prime window)
  const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23];
  const pStart = rng.int(0, 3);
  const start = rng.int(4, 34);
  const seq = [start];
  for (let k = 0; k < 4; k++) {
    seq.push(seq[seq.length - 1] + primes[pStart + k]);
  }
  const nextPrime = primes[pStart + 4];
  const nextVal = seq[4] + nextPrime;
  const d = buildDistractors(rng, nextVal, [-4, -2, 2, 4, 6]);
  const shownPrimes = primes.slice(pStart, pStart + 5).map((p) => `+${p}`).join(', ');
  return {
    subject: 'reasoning',
    difficulty,
    exams: allExams,
    questionEn: `Find the missing number in the series: ${seq.join(', ')}, ?`,
    questionBn: `সংখ্যা শ্রেণিটির পরবর্তী সংখ্যা নির্ণয় করুন: ${seq.join(', ')}, ?`,
    optionsEn: d.options,
    optionsBn: d.options,
    correctIndex: d.correctIndex,
    explanationEn: `Differences are consecutive prime numbers (${shownPrimes}). Therefore ${seq[4]} + ${nextPrime} = ${nextVal}.`,
    explanationBn: `পার্থক্যগুলো পরপর মৌলিক সংখ্যা (${shownPrimes})। তাই ${seq[4]} + ${nextPrime} = ${nextVal}।`,
  };
}

// Topic 2: Letter Series & Alphabet Analogy
function buildDynamicLetterSeries(
  rng: SeededRandom,
  difficulty: ExamDifficulty,
  allExams: Exclude<ExamTargetId, 'all'>[]
): Omit<ExamQuestion, 'id'> {
  const subType = rng.int(0, 3);

  if (subType === 0) {
    // Single-letter progression with randomized shift (+2, +3, +4, -2, -3)
    const startIdx = rng.int(0, 25);
    const shift = rng.pick([2, 3, 4, -2, -3]);
    const seq = [0, 1, 2, 3].map((k) => letterAt(startIdx + k * shift));
    const ans = letterAt(startIdx + 4 * shift);
    const d = buildStringDistractors(rng, ans, [
      letterAt(startIdx + 4 * shift + 1),
      letterAt(startIdx + 4 * shift - 1),
      letterAt(startIdx + 4 * shift + 2),
      letterAt(startIdx + 4 * shift - 2),
    ]);
    const shiftStr = shift > 0 ? `+${shift}` : `−${Math.abs(shift)}`;
    return {
      subject: 'reasoning',
      difficulty,
      exams: allExams,
      questionEn: `Complete the letter series: ${seq.join(', ')}, ?`,
      questionBn: `বর্ণমালা শ্রেণিটি সম্পূর্ণ করুন: ${seq.join(', ')}, ?`,
      optionsEn: d.options,
      optionsBn: d.options,
      correctIndex: d.correctIndex,
      explanationEn: `Each letter shifts by ${shiftStr} in the English alphabet (wrapping A–Z). Applying ${shiftStr} to ${seq[3]} gives ${ans}.`,
      explanationBn: `ইংরেজি বর্ণমালায় প্রতিটি অক্ষর ${shiftStr} ঘর করে পরিবর্তিত হচ্ছে। ${seq[3]}-এর সাথে ${shiftStr} করলে হয় ${ans}।`,
    };
  }

  if (subType === 1) {
    // 2-Letter pair series with independent shifts
    const a0 = rng.int(0, 25);
    const b0 = (a0 + rng.int(1, 6)) % 26;
    const sa = rng.pick([2, 3, 4]);
    const sb = rng.pick([2, 3, -2, -3]);
    const seq = [0, 1, 2, 3].map(
      (k) => `${letterAt(a0 + k * sa)}${letterAt(b0 + k * sb)}`
    );
    const ans = `${letterAt(a0 + 4 * sa)}${letterAt(b0 + 4 * sb)}`;
    const d = buildStringDistractors(rng, ans, [
      `${letterAt(a0 + 4 * sa + 1)}${letterAt(b0 + 4 * sb)}`,
      `${letterAt(a0 + 4 * sa)}${letterAt(b0 + 4 * sb + 1)}`,
      `${letterAt(a0 + 4 * sa - 1)}${letterAt(b0 + 4 * sb + 2)}`,
      `${letterAt(a0 + 4 * sa + 2)}${letterAt(b0 + 4 * sb - 1)}`,
    ]);
    const sbStr = sb > 0 ? `+${sb}` : `−${Math.abs(sb)}`;
    return {
      subject: 'reasoning',
      difficulty,
      exams: allExams,
      questionEn: `Find the next pair in the letter series: ${seq.join(', ')}, ?`,
      questionBn: `বর্ণজোড় শ্রেণিটির পরবর্তী পদ কোনটি: ${seq.join(', ')}, ?`,
      optionsEn: d.options,
      optionsBn: d.options,
      correctIndex: d.correctIndex,
      explanationEn: `1st letter shifts by +${sa} and 2nd letter shifts by ${sbStr} each step. From ${seq[3]}, we get ${ans}.`,
      explanationBn: `প্রথম অক্ষর +${sa} এবং দ্বিতীয় অক্ষর ${sbStr} করে এগোচ্ছে। ${seq[3]} থেকে পরবর্তী পদ হয় ${ans}।`,
    };
  }

  if (subType === 2) {
    // Opposite / Reverse Alphabet Pair Analogy (A↔Z, B↔Y...)
    const len = difficulty === 'basic' ? 2 : 3;
    const pickGroup = () => {
      const base = rng.int(0, 22);
      const step = rng.pick([1, 2, 3]);
      let out = '';
      for (let i = 0; i < len; i++) out += letterAt(base + i * step);
      return out;
    };
    const g1 = pickGroup();
    let g2 = pickGroup();
    if (g2 === g1) g2 = g1.split('').map((c) => shiftLetter(c, 5)).join('');
    const oppG1 = g1.split('').map(oppositeLetter).join('');
    const ans = g2.split('').map(oppositeLetter).join('');
    const d = buildStringDistractors(rng, ans, [
      ans.split('').map((c) => shiftLetter(c, 1)).join(''),
      ans.split('').map((c) => shiftLetter(c, -1)).join(''),
      ans.split('').reverse().join(''),
      g2.split('').map((c) => shiftLetter(c, 2)).join(''),
    ]);
    return {
      subject: 'reasoning',
      difficulty,
      exams: allExams,
      questionEn: `Complete the alphabet analogy: ${g1} : ${oppG1} :: ${g2} : ?`,
      questionBn: `বর্ণমালার সাদৃশ্যটি সম্পূর্ণ করুন: ${g1} : ${oppG1} :: ${g2} : ?`,
      optionsEn: d.options,
      optionsBn: d.options,
      correctIndex: d.correctIndex,
      explanationEn: `Opposite-letter rule (A↔Z, B↔Y, C↔X; position sum = 27): ${g1} → ${oppG1}. Applying the same opposite pairs to ${g2} gives ${ans}.`,
      explanationBn: `বিপরীত অক্ষরের নিয়ম (A↔Z, B↔Y; অবস্থানের যোগফল ২৭): ${g1} → ${oppG1}। একই নিয়মে ${g2} থেকে হয় ${ans}।`,
    };
  }

  // Sub-type 3: Uniform Shift Alphabet Analogy (e.g., BDF : EGI :: JLN : ?)
  const shift = rng.pick([2, 3, 4, -2, -3]);
  const a1 = rng.int(0, 20);
  const a2 = (a1 + rng.int(4, 14)) % 26;
  const gap = rng.pick([1, 2]);
  const w1 = `${letterAt(a1)}${letterAt(a1 + gap)}${letterAt(a1 + gap * 2)}`;
  const w2 = `${letterAt(a2)}${letterAt(a2 + gap)}${letterAt(a2 + gap * 2)}`;
  const c1 = w1.split('').map((ch) => shiftLetter(ch, shift)).join('');
  const ans = w2.split('').map((ch) => shiftLetter(ch, shift)).join('');
  const d = buildStringDistractors(rng, ans, [
    w2.split('').map((ch) => shiftLetter(ch, shift + 1)).join(''),
    w2.split('').map((ch) => shiftLetter(ch, shift - 1)).join(''),
    w2.split('').map((ch) => shiftLetter(ch, -shift)).join(''),
    ans.slice(0, 2) + shiftLetter(ans[2], 2),
  ]);
  const sLabel = shift > 0 ? `+${shift}` : `−${Math.abs(shift)}`;
  return {
    subject: 'reasoning',
    difficulty,
    exams: allExams,
    questionEn: `Select the related letter cluster: ${w1} : ${c1} :: ${w2} : ?`,
    questionBn: `সম্পর্কিত বর্ণগুচ্ছটি নির্বাচন করুন: ${w1} : ${c1} :: ${w2} : ?`,
    optionsEn: d.options,
    optionsBn: d.options,
    correctIndex: d.correctIndex,
    explanationEn: `Each letter shifts by ${sLabel} (${w1} → ${c1}). Shifting every letter of ${w2} by ${sLabel} gives ${ans}.`,
    explanationBn: `প্রতিটি অক্ষর ${sLabel} ঘর পরিবর্তিত হয়েছে (${w1} → ${c1})। একইভাবে ${w2}-এ ${sLabel} করলে হয় ${ans}।`,
  };
}

// Topic 3: Coding-Decoding (60+ Words Pool + Randomized Ciphers)
function buildDynamicCodingDecoding(
  rng: SeededRandom,
  difficulty: ExamDifficulty,
  allExams: Exclude<ExamTargetId, 'all'>[]
): Omit<ExamQuestion, 'id'> {
  const sampleWord = rng.pick(CODING_WORD_POOL);
  const targetWord = rng.pick(CODING_WORD_POOL.filter((w) => w !== sampleWord));

  const cipherKind =
    difficulty === 'basic'
      ? rng.pick(['shift', 'reverse', 'opposite'] as const)
      : rng.pick(['shift', 'reverse', 'rev-shift', 'opposite', 'vowel-cons', 'alt'] as const);

  let sampleCode = '';
  let answerCode = '';
  let expEn = '';
  let expBn = '';
  const distractors: string[] = [];

  if (cipherKind === 'shift') {
    const shift = rng.pick([1, 2, -1, 3, -2]);
    const encode = (w: string, s: number) => w.split('').map((c) => shiftLetter(c, s)).join('');
    sampleCode = encode(sampleWord, shift);
    answerCode = encode(targetWord, shift);
    const sLabel = shift > 0 ? `+${shift}` : `−${Math.abs(shift)}`;
    expEn = `Every letter shifts by ${sLabel} (${sampleWord} → ${sampleCode}). Applying ${sLabel} to ${targetWord} gives ${answerCode}.`;
    expBn = `প্রতিটি অক্ষর বর্ণমালায় ${sLabel} ঘর সরে গেছে (${sampleWord} → ${sampleCode})। তাই ${targetWord}-এ ${sLabel} প্রয়োগ করলে হয় ${answerCode}।`;
    distractors.push(
      encode(targetWord, shift + 1),
      encode(targetWord, shift - 1),
      answerCode.slice(0, -1) + shiftLetter(answerCode[answerCode.length - 1], 2)
    );
  } else if (cipherKind === 'reverse') {
    sampleCode = sampleWord.split('').reverse().join('');
    answerCode = targetWord.split('').reverse().join('');
    expEn = `The letters of the word are written in exact reverse order (${sampleWord} → ${sampleCode}). Reversing ${targetWord} gives ${answerCode}.`;
    expBn = `শব্দটির অক্ষরগুলো ঠিক উল্টো ক্রমে লেখা হয়েছে (${sampleWord} → ${sampleCode})। তাই ${targetWord}-কে উল্টো লিখলে হয় ${answerCode}।`;
    const swapped =
      answerCode.length >= 2
        ? answerCode[1] + answerCode[0] + answerCode.slice(2)
        : answerCode;
    distractors.push(
      swapped,
      answerCode.slice(0, -1) + shiftLetter(answerCode[answerCode.length - 1], 1),
      targetWord.split('').map((c) => shiftLetter(c, 1)).join('')
    );
  } else if (cipherKind === 'rev-shift') {
    const shift = rng.pick([1, -1, 2]);
    const encode = (w: string, s: number) =>
      w
        .split('')
        .reverse()
        .map((c) => shiftLetter(c, s))
        .join('');
    sampleCode = encode(sampleWord, shift);
    answerCode = encode(targetWord, shift);
    const sLabel = shift > 0 ? `+${shift}` : `−${Math.abs(shift)}`;
    expEn = `First reverse the word, then shift each letter by ${sLabel} (${sampleWord} → ${sampleCode}). For ${targetWord}, reverse & ${sLabel} gives ${answerCode}.`;
    expBn = `প্রথমে শব্দটি উল্টে দিয়ে প্রতিটি অক্ষরে ${sLabel} যোগ করা হয়েছে (${sampleWord} → ${sampleCode})। তাই ${targetWord} থেকে হয় ${answerCode}।`;
    distractors.push(
      targetWord.split('').map((c) => shiftLetter(c, shift)).join(''),
      encode(targetWord, shift + 1),
      targetWord.split('').reverse().join('')
    );
  } else if (cipherKind === 'opposite') {
    const encode = (w: string) => w.split('').map(oppositeLetter).join('');
    sampleCode = encode(sampleWord);
    answerCode = encode(targetWord);
    expEn = `Each letter is replaced by its opposite alphabet pair (A↔Z, B↔Y, C↔X...). So ${targetWord} becomes ${answerCode}.`;
    expBn = `প্রতিটি অক্ষর তার বিপরীত অক্ষর (A↔Z, B↔Y...) দিয়ে প্রতিস্থাপিত হয়েছে। তাই ${targetWord}-এর কোড হবে ${answerCode}।`;
    distractors.push(
      answerCode.split('').map((c) => shiftLetter(c, 1)).join(''),
      answerCode.split('').map((c) => shiftLetter(c, -1)).join(''),
      answerCode.split('').reverse().join('')
    );
  } else if (cipherKind === 'vowel-cons') {
    const vowels = new Set(['A', 'E', 'I', 'O', 'U']);
    const encode = (w: string, vShift: number, cShift: number) =>
      w
        .split('')
        .map((c) => shiftLetter(c, vowels.has(c) ? vShift : cShift))
        .join('');
    sampleCode = encode(sampleWord, 1, -1);
    answerCode = encode(targetWord, 1, -1);
    expEn = `Vowels (A, E, I, O, U) shift by +1 and Consonants shift by −1 (${sampleWord} → ${sampleCode}). Applying this to ${targetWord} yields ${answerCode}.`;
    expBn = `স্বরবর্ণ (A, E, I, O, U) +১ ঘর এবং ব্যঞ্জনবর্ণ −১ ঘর পরিবর্তিত হচ্ছে (${sampleWord} → ${sampleCode})। তাই ${targetWord} থেকে হয় ${answerCode}।`;
    distractors.push(
      encode(targetWord, -1, 1),
      encode(targetWord, 1, 1),
      encode(targetWord, -1, -1)
    );
  } else {
    // Alternating +1, -1, +1, -1
    const encode = (w: string, startSign: number) =>
      w
        .split('')
        .map((c, idx) => shiftLetter(c, idx % 2 === 0 ? startSign : -startSign))
        .join('');
    sampleCode = encode(sampleWord, 1);
    answerCode = encode(targetWord, 1);
    expEn = `Letters shift alternately by +1, −1, +1, −1... (${sampleWord} → ${sampleCode}). Applying +1, −1 alternately to ${targetWord} gives ${answerCode}.`;
    expBn = `অক্ষরগুলো পর্যায়ক্রমে +১, −১, +১, −১... করে বদলাচ্ছে (${sampleWord} → ${sampleCode})। তাই ${targetWord}-এর কোড হয় ${answerCode}।`;
    distractors.push(
      encode(targetWord, -1),
      targetWord.split('').map((c) => shiftLetter(c, 1)).join(''),
      targetWord.split('').map((c) => shiftLetter(c, -1)).join('')
    );
  }

  const d = buildStringDistractors(rng, answerCode, distractors);
  return {
    subject: 'reasoning',
    difficulty,
    exams: allExams,
    questionEn: `In a certain code language, "${sampleWord}" is coded as "${sampleCode}". How is "${targetWord}" coded in that language?`,
    questionBn: `একটি সাংকেতিক ভাষায় "${sampleWord}"-কে "${sampleCode}" লেখা হলে, "${targetWord}"-কে কীভাবে লেখা হবে?`,
    optionsEn: d.options,
    optionsBn: d.options,
    correctIndex: d.correctIndex,
    explanationEn: expEn,
    explanationBn: expBn,
  };
}

// Topic 4: Direction & Distance (Randomized start direction, turns, distances & Pythagoras)
function buildDynamicDirectionDistance(
  rng: SeededRandom,
  difficulty: ExamDifficulty,
  allExams: Exclude<ExamTargetId, 'all'>[]
): Omit<ExamQuestion, 'id'> {
  const askDistance = rng.next() < 0.55;

  if (askDistance) {
    const startDirIdx = rng.int(0, 3);
    const turnRight = rng.next() < 0.5;
    const secondDirIdx = (startDirIdx + (turnRight ? 1 : 3)) % 4;
    const [legA, legB, hyp] = rng.pick(PYTHAGORAS_TRIPLES);
    const useMeters = rng.next() < 0.45;
    const scale = useMeters && legA <= 12 && legB <= 12 ? rng.pick([1, 10]) : 1;
    const d1 = legA * scale;
    const d2 = legB * scale;
    const ans = hyp * scale;
    const unitEn = useMeters ? 'm' : 'km';
    const unitBn = useMeters ? 'মিটার' : 'কিমি';
    const turnEn = turnRight ? 'right' : 'left';
    const turnBn = turnRight ? 'ডানদিকে' : 'বাঁদিকে';
    const dir1 = COMPASS_DIRS[startDirIdx];
    const dir2 = COMPASS_DIRS[secondDirIdx];
    const person = rng.pick(MALE_NAMES);

    // For moderate/hard, sometimes add a 3rd U-turn leg so net legs still equal d1 and d2!
    const useThreeLegs = difficulty !== 'basic' && rng.next() < 0.45;
    if (useThreeLegs) {
      const extra = rng.int(2, 6) * scale;
      const firstLeg = d1 + extra;
      const d = buildDistractors(rng, ans, [-3 * scale, -2 * scale, -scale, scale, 2 * scale, 4 * scale]);
      return {
        subject: 'reasoning',
        difficulty,
        exams: allExams,
        questionEn: `${person.en} walks ${firstLeg} ${unitEn} towards ${dir1.en}, turns ${turnEn} and walks ${d2} ${unitEn}, then turns ${turnEn} again and walks ${extra} ${unitEn}. What is the shortest distance from the starting point?`,
        questionBn: `${person.bn} ${dir1.bn} দিকে ${firstLeg} ${unitBn} হেঁটে ${turnBn} ঘুরে ${d2} ${unitBn} গেল, এরপর আবার ${turnBn} ঘুরে ${extra} ${unitBn} হাঁটল। শুরু স্থান থেকে তার সোজাসুজি দূরত্ব কত?`,
        optionsEn: d.options.map((v) => `${v} ${unitEn}`) as [string, string, string, string],
        optionsBn: d.options.map((v) => `${v} ${unitBn}`) as [string, string, string, string],
        correctIndex: d.correctIndex,
        explanationEn: `Net ${dir1.en} distance = ${firstLeg} − ${extra} = ${d1} ${unitEn}; perpendicular ${dir2.en} distance = ${d2} ${unitEn}. By Pythagoras: √(${d1}² + ${d2}²) = ${ans} ${unitEn}.`,
        explanationBn: `${dir1.bn} দিকে নিট দূরত্ব = ${firstLeg} − ${extra} = ${d1} ${unitBn}; ${dir2.bn} দিকে দূরত্ব = ${d2} ${unitBn}। পিথাগোরাস সূত্র: √(${d1}² + ${d2}²) = ${ans} ${unitBn}।`,
      };
    }

    const d = buildDistractors(rng, ans, [-3 * scale, -2 * scale, -scale, scale, 2 * scale, 3 * scale]);
    return {
      subject: 'reasoning',
      difficulty,
      exams: allExams,
      questionEn: `${person.en} walks ${d1} ${unitEn} towards ${dir1.en}, then turns ${turnEn} and walks ${d2} ${unitEn} towards ${dir2.en}. How far is ${person.en} from the starting point?`,
      questionBn: `${person.bn} প্রথমে ${dir1.bn} দিকে ${d1} ${unitBn} গেল, তারপর ${turnBn} ঘুরে ${dir2.bn} দিকে ${d2} ${unitBn} হাঁটল। শুরু স্থান থেকে তার সোজাসুজি দূরত্ব কত?`,
      optionsEn: d.options.map((v) => `${v} ${unitEn}`) as [string, string, string, string],
      optionsBn: d.options.map((v) => `${v} ${unitBn}`) as [string, string, string, string],
      correctIndex: d.correctIndex,
      explanationEn: `Using Pythagoras theorem: √(${d1}² + ${d2}²) = √(${d1 * d1} + ${d2 * d2}) = √${ans * ans} = ${ans} ${unitEn}.`,
      explanationBn: `পিথাগোরাসের উপপাদ্য অনুযায়ী: √(${d1}² + ${d2}²) = √(${d1 * d1} + ${d2 * d2}) = √${ans * ans} = ${ans} ${unitBn}।`,
    };
  }

  // Final Facing Direction after 3 or 4 randomized turns
  const startDirIdx = rng.int(0, 3);
  const numTurns = difficulty === 'basic' ? 3 : 4;
  const turns: Array<'L' | 'R'> = [];
  const dists: number[] = [];
  let curDir = startDirIdx;
  const pathTraceEn: string[] = [COMPASS_DIRS[curDir].en];
  const pathTraceBn: string[] = [COMPASS_DIRS[curDir].bn];

  for (let t = 0; t < numTurns; t++) {
    const turn: 'L' | 'R' = rng.next() < 0.5 ? 'R' : 'L';
    turns.push(turn);
    dists.push(rng.int(3, 18));
    curDir = (curDir + (turn === 'R' ? 1 : 3)) % 4;
    pathTraceEn.push(`${turn === 'R' ? 'Right' : 'Left'}→${COMPASS_DIRS[curDir].en}`);
    pathTraceBn.push(`${turn === 'R' ? 'ডান' : 'বাঁ'}→${COMPASS_DIRS[curDir].bn}`);
  }

  const person = rng.pick(FEMALE_NAMES);
  const startDist = rng.int(4, 20);
  const unitEn = rng.pick(['km', 'm']);
  const unitBn = unitEn === 'km' ? 'কিমি' : 'মিটার';
  const stepClauseEn = turns
    .map((tr, idx) => `turns ${tr === 'R' ? 'right' : 'left'} (${dists[idx]} ${unitEn})`)
    .join(', then ');
  const stepClauseBn = turns
    .map((tr, idx) => `${tr === 'R' ? 'ডানদিকে' : 'বাঁদিকে'} ঘুরে ${dists[idx]} ${unitBn} হাঁটে`)
    .join(', এরপর ');

  return {
    subject: 'reasoning',
    difficulty,
    exams: allExams,
    questionEn: `${person.en} starts walking ${startDist} ${unitEn} towards ${COMPASS_DIRS[startDirIdx].en}, then ${stepClauseEn}. Which direction is ${person.en} facing now?`,
    questionBn: `${person.bn} ${COMPASS_DIRS[startDirIdx].bn} দিকে ${startDist} ${unitBn} হাঁটা শুরু করে, তারপর ${stepClauseBn}। এখন সে কোন দিকে মুখ করে আছে?`,
    optionsEn: ['North', 'East', 'South', 'West'],
    optionsBn: ['উত্তর', 'পূর্ব', 'দক্ষিণ', 'পশ্চিম'],
    correctIndex: curDir,
    explanationEn: `Direction trace: ${pathTraceEn.join(' → ')}. Final facing direction is ${COMPASS_DIRS[curDir].en}.`,
    explanationBn: `দিক পরিবর্তনের ধাপ: ${pathTraceBn.join(' → ')}। তাই চূড়ান্ত দিক হলো ${COMPASS_DIRS[curDir].bn}।`,
  };
}

// Topic 5: Blood Relations & Order/Ranking
function buildDynamicBloodOrRanking(
  rng: SeededRandom,
  difficulty: ExamDifficulty,
  allExams: Exclude<ExamTargetId, 'all'>[]
): Omit<ExamQuestion, 'id'> {
  const modeRoll = rng.next();

  if (modeRoll < 0.36) {
    // Order/Ranking: Total = Top + Bottom - 1
    const person = rng.pick([...MALE_NAMES, ...FEMALE_NAMES]);
    const topRank = rng.int(6, difficulty === 'basic' ? 24 : 42);
    const bottomRank = rng.int(7, difficulty === 'basic' ? 28 : 46);
    const total = topRank + bottomRank - 1;
    const d = buildDistractors(rng, total, [-2, -1, 1, 2, 3]);
    const useLeftRight = rng.next() < 0.5;
    return {
      subject: 'reasoning',
      difficulty,
      exams: allExams,
      questionEn: useLeftRight
        ? `In a row of cadets, ${person.en} is ${topRank}th from the left end and ${bottomRank}th from the right end. How many cadets are in the row?`
        : `In a class merit list, ${person.en} ranks ${topRank}th from the top and ${bottomRank}th from the bottom. How many students are in the class?`,
      questionBn: useLeftRight
        ? `ক্যাডেটদের একটি সারিতে ${person.bn} বাঁ দিক থেকে ${topRank}তম এবং ডান দিক থেকে ${bottomRank}তম স্থানে আছে। সারিতে মোট কতজন ক্যাডেট আছে?`
        : `একটি শ্রেণির মেধাতালিকায় ${person.bn} উপর থেকে ${topRank}তম এবং নিচ থেকে ${bottomRank}তম স্থানে আছে। শ্রেণিতে মোট কতজন ছাত্রছাত্রী আছে?`,
      optionsEn: d.options,
      optionsBn: d.options,
      correctIndex: d.correctIndex,
      explanationEn: `Ranking Formula: Total = Top + Bottom − 1 = ${topRank} + ${bottomRank} − 1 = ${total}.`,
      explanationBn: `ক্রম নির্ণয়ের সূত্র: মোট সংখ্যা = (প্রথম দিকের স্থান + বিপরীত দিকের স্থান) − ১ = ${topRank} + ${bottomRank} − ১ = ${total}।`,
    };
  }

  if (modeRoll < 0.66) {
    // Order/Ranking: Opposite rank OR people between two positions
    const askBetween = difficulty !== 'basic' && rng.next() < 0.45;
    if (askBetween) {
      const p1 = rng.pick(MALE_NAMES);
      const p2 = rng.pick(FEMALE_NAMES);
      const leftPos = rng.int(6, 19);
      const rightPos = rng.int(6, 19);
      const between = rng.int(4, 18);
      const total = leftPos + rightPos + between;
      const d = buildDistractors(rng, between, [-2, -1, 1, 2, 3]);
      return {
        subject: 'reasoning',
        difficulty,
        exams: allExams,
        questionEn: `In a line of ${total} students, ${p1.en} is ${leftPos}th from the left and ${p2.en} is ${rightPos}th from the right. How many students sit strictly between them?`,
        questionBn: `${total} জন ছাত্রছাত্রীর সারিতে ${p1.bn} বাঁ দিক থেকে ${leftPos}তম এবং ${p2.bn} ডান দিক থেকে ${rightPos}তম স্থানে আছে। তাদের দুজনের মাঝখানে কতজন বসে আছে?`,
        optionsEn: d.options,
        optionsBn: d.options,
        correctIndex: d.correctIndex,
        explanationEn: `Since ${leftPos} + ${rightPos} = ${leftPos + rightPos} < ${total} (no overlap), Between = Total − (Left + Right) = ${total} − ${leftPos + rightPos} = ${between}.`,
        explanationBn: `যেহেতু ${leftPos} + ${rightPos} = ${leftPos + rightPos} < ${total}, তাই মাঝখানের সংখ্যা = ${total} − (${leftPos} + ${rightPos}) = ${between}।`,
      };
    }

    const person = rng.pick([...MALE_NAMES, ...FEMALE_NAMES]);
    const total = rng.int(26, 78);
    const fromTop = rng.int(5, total - 6);
    const fromBottom = total - fromTop + 1;
    const d = buildDistractors(rng, fromBottom, [-2, -1, 1, 2, 3]);
    return {
      subject: 'reasoning',
      difficulty,
      exams: allExams,
      questionEn: `In an exam rank list of ${total} candidates, ${person.en} is ${fromTop}th from the top. What is ${person.en}'s rank from the bottom?`,
      questionBn: `${total} জন পরীক্ষার্থীর তালিকায় ${person.bn} উপর থেকে ${fromTop}তম স্থানে আছে। নিচ থেকে তার স্থান কততম?`,
      optionsEn: d.options.map((v) => `${v}th`) as [string, string, string, string],
      optionsBn: d.options.map((v) => `${v}তম`) as [string, string, string, string],
      correctIndex: d.correctIndex,
      explanationEn: `Formula: Rank from Bottom = (Total − Rank from Top) + 1 = (${total} − ${fromTop}) + 1 = ${fromBottom}th.`,
      explanationBn: `সূত্র: নিচ থেকে স্থান = (মোট সংখ্যা − উপর থেকে স্থান) + ১ = (${total} − ${fromTop}) + ১ = ${fromBottom}তম।`,
    };
  }

  // Dynamic Blood Relation Chains with randomized Indian names
  const shuffledMales = rng.shuffle(MALE_NAMES);
  const shuffledFemales = rng.shuffle(FEMALE_NAMES);
  const m1 = shuffledMales[0];
  const m2 = shuffledMales[1];
  const m3 = shuffledMales[2];
  const f1 = shuffledFemales[0];
  const f2 = shuffledFemales[1];

  const templates: Array<{
    qEn: string;
    qBn: string;
    optsEn: [string, string, string, string];
    optsBn: [string, string, string, string];
    correctIndex: number;
    expEn: string;
    expBn: string;
  }> = [
    {
      qEn: `${m1.en} is the brother of ${f1.en}. ${m2.en} is the husband of ${f1.en}. How is ${m2.en} related to ${m1.en}?`,
      qBn: `${m1.bn} হলো ${f1.bn}-এর ভাই। ${m2.bn} হলো ${f1.bn}-এর স্বামী। ${m2.bn}, ${m1.bn}-এর কে হন?`,
      optsEn: ['Brother', 'Brother-in-law', 'Uncle', 'Cousin'],
      optsBn: ['ভাই', 'ভগ্নীপতি (Brother-in-law)', 'কাকা', 'মামাতো ভাই'],
      correctIndex: 1,
      expEn: `The husband of one's sister (${f1.en}) is one's Brother-in-law.`,
      expBn: `বোনের (${f1.bn}) স্বামী হলেন ভগ্নীপতি (Brother-in-law)।`,
    },
    {
      qEn: `${f1.en} is the mother of ${m1.en}. ${m2.en} is the brother of ${f1.en}. How is ${m2.en} related to ${m1.en}?`,
      qBn: `${f1.bn} হলেন ${m1.bn}-এর মা। ${m2.bn} হলেন ${f1.bn}-এর ভাই। ${m2.bn}, ${m1.bn}-এর কে হন?`,
      optsEn: ['Paternal Uncle', 'Maternal Uncle', 'Father', 'Grandfather'],
      optsBn: ['কাকা', 'মামা (Maternal Uncle)', 'বাবা', 'দাদু'],
      correctIndex: 1,
      expEn: `Mother's brother is Maternal Uncle (Mama).`,
      expBn: `মায়ের ভাই হলেন মামা (Maternal Uncle)।`,
    },
    {
      qEn: `${m1.en} is the father of ${f1.en}. ${f2.en} is the sister of ${m1.en}. How is ${f2.en} related to ${f1.en}?`,
      qBn: `${m1.bn} হলেন ${f1.bn}-এর বাবা। ${f2.bn} হলেন ${m1.bn}-এর বোন। ${f2.bn}, ${f1.bn}-এর কে হন?`,
      optsEn: ['Maternal Aunt', 'Paternal Aunt', 'Mother', 'Sister'],
      optsBn: ['মাসি', 'পিসি (Paternal Aunt)', 'মা', 'বোন'],
      correctIndex: 1,
      expEn: `Father's sister is Paternal Aunt (Pisi).`,
      expBn: `বাবার বোন হলেন পিসি (Paternal Aunt)।`,
    },
    {
      qEn: `${m1.en} is the brother of ${m2.en}. ${m3.en} is the son of ${m1.en}. How is ${m3.en} related to ${m2.en}?`,
      qBn: `${m1.bn} হলো ${m2.bn}-এর ভাই। ${m3.bn} হলো ${m1.bn}-এর ছেলে। ${m3.bn}, ${m2.bn}-এর কে হয়?`,
      optsEn: ['Son', 'Nephew', 'Cousin', 'Brother'],
      optsBn: ['ছেলে', 'ভাইপো (Nephew)', 'কাজিন', 'ভাই'],
      correctIndex: 1,
      expEn: `Brother's son is Nephew.`,
      expBn: `ভাইয়ের ছেলে হলো ভাইপো (Nephew)।`,
    },
    {
      qEn: `${f1.en} is the sister of ${m1.en}. ${f2.en} is the daughter of ${f1.en}. How is ${f2.en} related to ${m1.en}?`,
      qBn: `${f1.bn} হলো ${m1.bn}-এর বোন। ${f2.bn} হলো ${f1.bn}-এর মেয়ে। ${f2.bn}, ${m1.bn}-এর কে হয়?`,
      optsEn: ['Daughter', 'Niece', 'Cousin', 'Sister'],
      optsBn: ['মেয়ে', 'ভাগ্নি (Niece)', 'কাজিন', 'বোন'],
      correctIndex: 1,
      expEn: `Sister's daughter is Niece.`,
      expBn: `বোনের মেয়ে হলো ভাগ্নি (Niece)।`,
    },
    {
      qEn: `${m1.en} is the son of ${m2.en}. ${f1.en} is the wife of ${m1.en}. How is ${f1.en} related to ${m2.en}?`,
      qBn: `${m1.bn} হলো ${m2.bn}-এর ছেলে। ${f1.bn} হলো ${m1.bn}-এর স্ত্রী। ${f1.bn}, ${m2.bn}-এর কে হন?`,
      optsEn: ['Daughter', 'Daughter-in-law', 'Sister-in-law', 'Niece'],
      optsBn: ['মেয়ে', 'বৌমা (Daughter-in-law)', 'শ্যালিকা', 'ভাগ্নি'],
      correctIndex: 1,
      expEn: `Son's wife is Daughter-in-law.`,
      expBn: `ছেলের স্ত্রী হলেন বৌমা (Daughter-in-law)।`,
    },
    {
      qEn: `${f1.en} is the daughter of ${f2.en}. ${m1.en} is the husband of ${f1.en}. How is ${m1.en} related to ${f2.en}?`,
      qBn: `${f1.bn} হলো ${f2.bn}-এর মেয়ে। ${m1.bn} হলো ${f1.bn}-এর স্বামী। ${m1.bn}, ${f2.bn}-এর কে হন?`,
      optsEn: ['Son', 'Son-in-law', 'Brother-in-law', 'Nephew'],
      optsBn: ['ছেলে', 'জামাই (Son-in-law)', 'ভগ্নীপতি', 'ভাইপো'],
      correctIndex: 1,
      expEn: `Daughter's husband is Son-in-law.`,
      expBn: `মেয়ের স্বামী হলেন জামাই (Son-in-law)।`,
    },
    {
      qEn: `${f1.en} is the wife of ${m1.en}. ${m2.en} is the father of ${f1.en}. How is ${m2.en} related to ${m1.en}?`,
      qBn: `${f1.bn} হলো ${m1.bn}-এর স্ত্রী। ${m2.bn} হলেন ${f1.bn}-এর বাবা। ${m2.bn}, ${m1.bn}-এর কে হন?`,
      optsEn: ['Uncle', 'Father-in-law', 'Father', 'Brother-in-law'],
      optsBn: ['মামা', 'শ্বশুর (Father-in-law)', 'বাবা', 'শ্যালক'],
      correctIndex: 1,
      expEn: `Wife's father is Father-in-law.`,
      expBn: `স্ত্রীর বাবা হলেন শ্বশুর (Father-in-law)।`,
    },
    {
      qEn: `${m1.en} is the father of ${m2.en}, and ${m2.en} is the father of ${f1.en}. How is ${m1.en} related to ${f1.en}?`,
      qBn: `${m1.bn} হলেন ${m2.bn}-এর বাবা, এবং ${m2.bn} হলেন ${f1.bn}-এর বাবা। ${m1.bn}, ${f1.bn}-এর কে হন?`,
      optsEn: ['Uncle', 'Grandfather', 'Father', 'Brother'],
      optsBn: ['কাকা', 'ঠাকুরদা (Grandfather)', 'বাবা', 'দাদা'],
      correctIndex: 1,
      expEn: `Father's father is Paternal Grandfather.`,
      expBn: `বাবার বাবা হলেন ঠাকুরদা (Grandfather)।`,
    },
    {
      qEn: `${f1.en} is the mother of ${f2.en}, and ${f2.en} is the mother of ${m1.en}. How is ${f1.en} related to ${m1.en}?`,
      qBn: `${f1.bn} হলেন ${f2.bn}-এর মা, এবং ${f2.bn} হলেন ${m1.bn}-এর মা। ${f1.bn}, ${m1.bn}-এর কে হন?`,
      optsEn: ['Aunt', 'Maternal Grandmother', 'Mother', 'Sister'],
      optsBn: ['মাসি', 'দিদিমা (Maternal Grandmother)', 'মা', 'দিদি'],
      correctIndex: 1,
      expEn: `Mother's mother is Maternal Grandmother.`,
      expBn: `মায়ের মা হলেন দিদিমা (Maternal Grandmother)।`,
    },
  ];

  const chosen = rng.pick(templates);
  return {
    subject: 'reasoning',
    difficulty,
    exams: allExams,
    questionEn: chosen.qEn,
    questionBn: chosen.qBn,
    optionsEn: chosen.optsEn,
    optionsBn: chosen.optsBn,
    correctIndex: chosen.correctIndex,
    explanationEn: chosen.expEn,
    explanationBn: chosen.expBn,
  };
}

// Topic 6: Mathematical Operations / Symbol Substitution (Guaranteed Clean Integer Division + BODMAS)
function buildDynamicSymbolSubstitution(
  rng: SeededRandom,
  difficulty: ExamDifficulty,
  allExams: Exclude<ExamTargetId, 'all'>[]
): Omit<ExamQuestion, 'id'> {
  type Op = '+' | '−' | '×' | '÷';
  // Bijective mappings: codedSymbol -> realOperator
  const mappings: Array<Record<Op, Op>> = [
    { '+': '×', '−': '÷', '×': '+', '÷': '−' },
    { '+': '÷', '−': '×', '×': '−', '÷': '+' },
    { '+': '−', '−': '+', '×': '÷', '÷': '×' },
    { '+': '×', '−': '+', '×': '÷', '÷': '−' },
    { '+': '÷', '−': '+', '×': '−', '÷': '×' },
  ];
  const map = rng.pick(mappings);
  const inv: Record<Op, Op> = { '+': '+', '−': '−', '×': '×', '÷': '÷' };
  (Object.keys(map) as Op[]).forEach((coded) => {
    inv[map[coded]] = coded;
  });

  const divisor = rng.int(2, difficulty === 'basic' ? 7 : 12);
  const quotient = rng.int(2, difficulty === 'basic' ? 9 : 14);
  const dividend = divisor * quotient;
  const mult = rng.int(2, difficulty === 'basic' ? 6 : 9);
  const addVal = rng.int(4, 24);
  const subVal = rng.int(2, Math.max(3, Math.min(20, quotient * mult + addVal - 3)));

  const form = rng.int(0, 2);
  let codedExpr = '';
  let realExpr = '';
  let stepEn = '';
  let stepBn = '';
  let ans = 0;

  if (form === 0) {
    // Real: dividend ÷ divisor × mult + addVal − subVal
    const prod = quotient * mult;
    ans = prod + addVal - subVal;
    codedExpr = `${dividend} ${inv['÷']} ${divisor} ${inv['×']} ${mult} ${inv['+']} ${addVal} ${inv['−']} ${subVal}`;
    realExpr = `${dividend} ÷ ${divisor} × ${mult} + ${addVal} − ${subVal}`;
    stepEn = `Substitute symbols → ${realExpr}. By BODMAS: (${dividend} ÷ ${divisor}) = ${quotient} → ${quotient} × ${mult} = ${prod} → ${prod} + ${addVal} − ${subVal} = ${ans}.`;
    stepBn = `চিহ্ন বদলে পাই → ${realExpr}। BODMAS নিয়ম: (${dividend} ÷ ${divisor}) = ${quotient} → ${quotient} × ${mult} = ${prod} → ${prod} + ${addVal} − ${subVal} = ${ans}।`;
  } else if (form === 1) {
    // Real: addVal + mult × m2 − dividend ÷ divisor
    const m2 = rng.int(3, 9);
    const prod = mult * m2;
    const baseAdd = addVal + (prod + addVal <= quotient ? quotient + 5 : 0);
    ans = baseAdd + prod - quotient;
    codedExpr = `${baseAdd} ${inv['+']} ${mult} ${inv['×']} ${m2} ${inv['−']} ${dividend} ${inv['÷']} ${divisor}`;
    realExpr = `${baseAdd} + ${mult} × ${m2} − ${dividend} ÷ ${divisor}`;
    stepEn = `Substitute symbols → ${realExpr}. By BODMAS: ${dividend} ÷ ${divisor} = ${quotient}, ${mult} × ${m2} = ${prod} → ${baseAdd} + ${prod} − ${quotient} = ${ans}.`;
    stepBn = `চিহ্ন বদলে পাই → ${realExpr}। BODMAS নিয়ম: ${dividend} ÷ ${divisor} = ${quotient}, ${mult} × ${m2} = ${prod} → ${baseAdd} + ${prod} − ${quotient} = ${ans}।`;
  } else {
    // Real: m1 × mult − dividend ÷ divisor + addVal
    const m1 = rng.int(3, 10);
    const prod = m1 * mult;
    const extraAdd = addVal + (prod + addVal <= quotient ? quotient + 4 : 0);
    ans = prod - quotient + extraAdd;
    codedExpr = `${m1} ${inv['×']} ${mult} ${inv['−']} ${dividend} ${inv['÷']} ${divisor} ${inv['+']} ${extraAdd}`;
    realExpr = `${m1} × ${mult} − ${dividend} ÷ ${divisor} + ${extraAdd}`;
    stepEn = `Substitute symbols → ${realExpr}. By BODMAS: ${dividend} ÷ ${divisor} = ${quotient}, ${m1} × ${mult} = ${prod} → ${prod} − ${quotient} + ${extraAdd} = ${ans}.`;
    stepBn = `চিহ্ন বদলে পাই → ${realExpr}। BODMAS নিয়ম: ${dividend} ÷ ${divisor} = ${quotient}, ${m1} × ${mult} = ${prod} → ${prod} − ${quotient} + ${extraAdd} = ${ans}।`;
  }

  const ruleTextEn = `"+" means "${map['+']}", "−" means "${map['−']}", "×" means "${map['×']}", and "÷" means "${map['÷']}"`;
  const ruleTextBn = `"+" মানে "${map['+']}", "−" মানে "${map['−']}", "×" মানে "${map['×']}" এবং "÷" মানে "${map['÷']}"`;
  const d = buildDistractors(rng, ans, [-6, -4, -2, 2, 4, 6, 8]);

  return {
    subject: 'reasoning',
    difficulty,
    exams: allExams,
    questionEn: `If ${ruleTextEn}, then find the value of: ${codedExpr} = ?`,
    questionBn: `যদি ${ruleTextBn} হয়, তবে মান নির্ণয় করুন: ${codedExpr} = ?`,
    optionsEn: d.options,
    optionsBn: d.options,
    correctIndex: d.correctIndex,
    explanationEn: stepEn,
    explanationBn: stepBn,
  };
}

function generateProceduralReasoningQuestions(
  rng: SeededRandom,
  count: number,
  difficulty: ExamDifficulty,
  excludedSignatures: Set<string>
): ExamQuestion[] {
  const out: ExamQuestion[] = [];
  const localSigs = new Set<string>();
  const allExams: Exclude<ExamTargetId, 'all'>[] = ['ssc-gd', 'agniveer-gd', 'kp', 'wbp'];

  // Shuffled round-robin across all 6 core Reasoning topics
  const generators = [
    { tag: 'ns', fn: buildDynamicNumberSeries },
    { tag: 'ls', fn: buildDynamicLetterSeries },
    { tag: 'cd', fn: buildDynamicCodingDecoding },
    { tag: 'dd', fn: buildDynamicDirectionDistance },
    { tag: 'br', fn: buildDynamicBloodOrRanking },
    { tag: 'mo', fn: buildDynamicSymbolSubstitution },
  ];
  const topicOrder = rng.shuffle([0, 1, 2, 3, 4, 5]);

  for (let slot = 0; slot < count; slot++) {
    const gen = generators[topicOrder[slot % generators.length]];
    let created: ExamQuestion | null = null;

    for (let attempt = 0; attempt < 16; attempt++) {
      const candidate = gen.fn(rng, difficulty, allExams);
      const sig = `proc-rsn-${gen.tag}-h-${hashQuestionSignature(candidate.questionEn)}`;

      // Strictly prevent repeats within this session AND across recent tests
      if (!localSigs.has(sig) && (!excludedSignatures.has(sig) || attempt >= 13)) {
        localSigs.add(sig);
        created = { id: sig, ...candidate };
        break;
      }
    }

    if (created) out.push(created);
  }

  return out;
}

function shuffleQuestionOptions(q: ExamQuestion, rng: SeededRandom): ExamQuestion {
  const order = rng.shuffle([0, 1, 2, 3]);
  return {
    ...q,
    optionsEn: [
      q.optionsEn[order[0]],
      q.optionsEn[order[1]],
      q.optionsEn[order[2]],
      q.optionsEn[order[3]],
    ],
    optionsBn: [
      q.optionsBn[order[0]],
      q.optionsBn[order[1]],
      q.optionsBn[order[2]],
      q.optionsBn[order[3]],
    ],
    correctIndex: order.indexOf(q.correctIndex),
  };
}

function difficultyDistance(qDiff: ExamDifficulty, targetDiff: ExamDifficulty): number {
  const rank: Record<ExamDifficulty, number> = { basic: 0, moderate: 1, hard: 2 };
  return Math.abs(rank[qDiff] - rank[targetDiff]);
}

/**
 * Generates a randomized exam question paper with:
 * - Level-scaled difficulty (Basic Lv 1-3, Moderate Lv 4-7, Hard Lv 8+)
 * - 6 procedural Reasoning generators + expanded 50-question static Reasoning bank
 * - Zero-repetition filtering via `lumen_seen_exam_questions` (unique hashes for both static & procedural)
 * - Exact determinism when `avoidSeen === false` (for Synced Seed / 1v1 Exam Battle!)
 */
export function generateExamPaper(params: {
  examId: ExamTargetId;
  subjectId: ExamSubjectId;
  mode: ExamModeId;
  seed: string;
  examLevel?: number;
  questionCountOverride?: number;
  avoidSeen?: boolean;
}): ExamQuestion[] {
  const {
    examId,
    subjectId,
    mode,
    seed,
    examLevel = 1,
    questionCountOverride,
    avoidSeen = true,
  } = params;

  const targetDifficulty = getDifficultyForExamLevel(examLevel);
  const rng = new SeededRandom(
    `exam-v3:${examId}:${subjectId}:${mode}:lv${examLevel}:${seed}`
  );
  const neededCount = questionCountOverride ?? EXAM_MODE_CONFIG[mode].questionCount;

  // Zero-repetition handling (solo mode only so 1v1 seeds stay 100% identical across devices)
  let seenIds = avoidSeen ? getSeenExamQuestionIds() : new Set<string>();
  if (avoidSeen) {
    const categoryCurated = CURATED_QUESTIONS.filter((q) => {
      const subOk = subjectId === 'all' || q.subject === subjectId;
      const examOk = examId === 'all' || q.exams.includes(examId);
      return subOk && examOk;
    });
    const seenInCategory = categoryCurated.filter((q) => seenIds.has(q.id));
    if (
      categoryCurated.length > 0 &&
      seenInCategory.length / categoryCurated.length >= 0.9
    ) {
      // 90%+ of this category's curated bank completed -> refresh only this category's static IDs
      const nextSeen = new Set(seenIds);
      for (const q of categoryCurated) {
        nextSeen.delete(q.id);
      }
      saveSeenExamQuestionIds(nextSeen);
      seenIds = nextSeen;
    }
  }

  const excludedProc = avoidSeen ? seenIds : new Set<string>();
  const mathBatchSize = subjectId === 'math' ? Math.max(24, neededCount + 8) : 16;
  const rsnBatchSize = subjectId === 'reasoning' ? Math.max(24, neededCount + 8) : 18;

  const procMath = generateProceduralMathQuestions(rng, mathBatchSize, targetDifficulty, excludedProc);
  const procReasoning = generateProceduralReasoningQuestions(
    rng,
    rsnBatchSize,
    targetDifficulty,
    excludedProc
  );

  const sortCandidates = (list: ExamQuestion[]): ExamQuestion[] => {
    const shuffled = rng.shuffle(list);
    return [...shuffled].sort((a, b) => {
      const aSeen = avoidSeen && seenIds.has(getQuestionSignature(a)) ? 1 : 0;
      const bSeen = avoidSeen && seenIds.has(getQuestionSignature(b)) ? 1 : 0;
      if (aSeen !== bSeen) return aSeen - bSeen;

      const aExamMatch = examId === 'all' || a.exams.includes(examId) ? 0 : 1;
      const bExamMatch = examId === 'all' || b.exams.includes(examId) ? 0 : 1;
      if (aExamMatch !== bExamMatch) return aExamMatch - bExamMatch;

      const aDiffDist = difficultyDistance(a.difficulty, targetDifficulty);
      const bDiffDist = difficultyDistance(b.difficulty, targetDifficulty);
      return aDiffDist - bDiffDist;
    });
  };

  const usedIds = new Set<string>();
  const usedPrompts = new Set<string>();
  const tryPushUnique = (target: ExamQuestion[], q: ExamQuestion): boolean => {
    const sig = getQuestionSignature(q);
    const promptKey = hashQuestionSignature(q.questionEn);
    if (usedIds.has(sig) || usedPrompts.has(promptKey)) return false;
    usedIds.add(sig);
    usedPrompts.add(promptKey);
    target.push(q);
    return true;
  };

  let selected: ExamQuestion[] = [];

  if (subjectId === 'reasoning') {
    // Rich balanced blend: ~60% fresh procedural (across all 6 topics) + ~40% unseen static Reasoning
    const staticRsn = sortCandidates(CURATED_QUESTIONS.filter((q) => q.subject === 'reasoning'));
    const dynamicRsn = rng.shuffle(procReasoning);
    const dynamicQuota = Math.ceil(neededCount * 0.6);
    const staticQuota = neededCount - dynamicQuota;

    let dynAdded = 0;
    for (const q of dynamicRsn) {
      if (dynAdded >= dynamicQuota) break;
      if (tryPushUnique(selected, q)) dynAdded += 1;
    }

    let statAdded = 0;
    for (const q of staticRsn) {
      if (statAdded >= staticQuota || selected.length >= neededCount) break;
      if (tryPushUnique(selected, q)) statAdded += 1;
    }

    for (const q of [...dynamicRsn, ...staticRsn]) {
      if (selected.length >= neededCount) break;
      tryPushUnique(selected, q);
    }

    selected = rng.shuffle(selected);
  } else if (subjectId === 'all') {
    const weights: Record<CoreSubjectId, number> =
      examId === 'agniveer-gd'
        ? { gk: 0.25, science: 0.35, math: 0.25, reasoning: 0.15 }
        : examId === 'kp' || examId === 'wbp'
          ? { gk: 0.35, math: 0.25, reasoning: 0.25, science: 0.15 }
          : { gk: 0.3, math: 0.25, reasoning: 0.25, science: 0.2 };

    const staticGk = sortCandidates(CURATED_QUESTIONS.filter((q) => q.subject === 'gk'));
    const staticSci = sortCandidates(CURATED_QUESTIONS.filter((q) => q.subject === 'science'));
    const staticMath = sortCandidates(CURATED_QUESTIONS.filter((q) => q.subject === 'math'));
    const staticRsn = sortCandidates(CURATED_QUESTIONS.filter((q) => q.subject === 'reasoning'));

    // Interleave procedural & static for math and reasoning so every mixed test has fresh variety
    const interleave = (a: ExamQuestion[], b: ExamQuestion[]): ExamQuestion[] => {
      const merged: ExamQuestion[] = [];
      const maxLen = Math.max(a.length, b.length);
      for (let i = 0; i < maxLen; i++) {
        if (i < a.length) merged.push(a[i]);
        if (i < b.length) merged.push(b[i]);
      }
      return merged;
    };

    const bySubject: Record<CoreSubjectId, ExamQuestion[]> = {
      gk: staticGk,
      math: interleave(rng.shuffle(procMath), staticMath),
      reasoning: interleave(rng.shuffle(procReasoning), staticRsn),
      science: staticSci,
    };

    const subjectsOrder: CoreSubjectId[] = ['gk', 'math', 'reasoning', 'science'];
    for (const sub of subjectsOrder) {
      const targetSubCount = Math.max(1, Math.round(neededCount * weights[sub]));
      let added = 0;
      for (const q of bySubject[sub]) {
        if (selected.length >= neededCount || added >= targetSubCount) break;
        if (tryPushUnique(selected, q)) added += 1;
      }
    }

    const fallbackPool = sortCandidates([...CURATED_QUESTIONS, ...procMath, ...procReasoning]);
    for (const q of fallbackPool) {
      if (selected.length >= neededCount) break;
      tryPushUnique(selected, q);
    }

    selected = rng.shuffle(selected);
  } else {
    const allPool = [...CURATED_QUESTIONS, ...procMath, ...procReasoning].filter(
      (q) => q.subject === subjectId
    );
    const prioritized = sortCandidates(allPool);
    for (const q of prioritized) {
      if (selected.length >= neededCount) break;
      tryPushUnique(selected, q);
    }
    selected = rng.shuffle(selected);
  }

  return selected.map((q) => shuffleQuestionOptions(q, rng));
}

/* ============================================================================
 * 1v1 EXAM BATTLE SCORING (ACCURACY + SPEED) & ROOM / SEED LINKS
 * ============================================================================ */

export function calculateExamBattleQuestionScore(
  isCorrect: boolean,
  responseMs: number
): { points: number; speedBonus: number } {
  if (!isCorrect) return { points: 0, speedBonus: 0 };
  const clampedMs = Math.max(400, Math.min(18000, responseMs));
  const speedRatio = Math.max(0, (18000 - clampedMs) / 18000);
  const speedBonus = Math.round(speedRatio * 50);
  return { points: 100 + speedBonus, speedBonus };
}

const CODE_TO_EXAM: Record<string, ExamTargetId> = {
  al: 'all',
  sg: 'ssc-gd',
  ag: 'agniveer-gd',
  kp: 'kp',
  wb: 'wbp',
};

const VALID_SUBJECT_IDS = new Set<ExamSubjectId>(['all', 'gk', 'math', 'reasoning', 'science']);

export function buildExamChallengeUrl(payload: ExamChallengePayload): string {
  const baseUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';
  const examCode = getExamTargetDef(payload.examId).shortCode;
  const seed = payload.seed.trim().toUpperCase().slice(0, 12) || generateSeedCode();
  const player = sanitizeDisplayText(payload.challengerName, 'Aspirant', 22);
  const score = clampDecimal(payload.targetScore, 0, ANTI_CHEAT_BOUNDS.MAX_EXAM_SOLO_SCORE, 0);
  const acc = clampInt(payload.targetAccuracy, 0, 100, 0);
  const modeCode = payload.mode === 'mock' ? 'm' : 's';

  const canonical = `${examCode}|${modeCode}|${payload.subjectId}|${seed}|${player}|${score}|${acc}|${payload.negativeMarking ? 1 : 0}`;
  const sig = computeIntegritySeal(canonical, 'exam-ch');

  const params = new URLSearchParams();
  params.set('ex', examCode);
  params.set('em', modeCode);
  params.set('es', seed);
  params.set('ep', player);
  params.set('esc', `${score},${acc}`);
  params.set('esig', sig);
  if (payload.subjectId !== 'all') {
    params.set('esub', payload.subjectId);
  }
  if (payload.negativeMarking) {
    params.set('eneg', '1');
  }
  return `${baseUrl}?${params.toString()}`;
}

export function buildExamWhatsAppShareUrl(
  payload: ExamChallengePayload,
  lang: Language
): string {
  const url = buildExamChallengeUrl(payload);
  const examDef = getExamTargetDef(payload.examId);
  const examName = lang === 'bn' ? examDef.labelBn : examDef.labelEn;
  const maxMarks =
    EXAM_MODE_CONFIG[payload.mode].questionCount * EXAM_MODE_CONFIG[payload.mode].marksPerCorrect;

  const msg =
    lang === 'bn'
      ? `📚 লুমেন প্রতিযোগিতামূলক পরীক্ষা চ্যালেঞ্জ!\n${payload.challengerName} ${examName}-এ ${payload.targetScore}/${maxMarks} (${payload.targetAccuracy}% সঠিক) স্কোর করেছেন। তুমি কি এই মক টেস্টে জিততে পারবে? 👇\n${url}`
      : `📚 Lumen Competitive Exam Challenge!\n${payload.challengerName} scored ${payload.targetScore}/${maxMarks} (${payload.targetAccuracy}% accuracy) in ${examName}. Can you beat this score? 👇\n${url}`;

  return `https://wa.me/?text=${encodeURIComponent(msg)}`;
}

export function parseExamChallengeFromQuery(search: string): ExamChallengePayload | null {
  try {
    const trimmed = search.trim();
    if (!trimmed) return null;
    const params = new URLSearchParams(trimmed.startsWith('?') ? trimmed : `?${trimmed}`);
    const exCode = params.get('ex');
    const seed = params.get('es');
    if (!exCode || !seed) return null;

    const examId = CODE_TO_EXAM[exCode.toLowerCase()];
    if (!examId) return null;

    const modeRaw = params.get('em');
    const mode: ExamModeId = modeRaw === 'm' ? 'mock' : 'sprint';

    const rawSub = params.get('esub') as ExamSubjectId | null;
    const subjectId: ExamSubjectId = rawSub && VALID_SUBJECT_IDS.has(rawSub) ? rawSub : 'all';

    const negParam = params.get('eneg');
    const negativeMarking =
      negParam === '1'
        ? true
        : negParam === '0'
          ? false
          : EXAM_MODE_CONFIG[mode].defaultNegativeMarking;

    const [scoreStr, accStr] = (params.get('esc') || '0,0').split(',');
    const maxMarks =
      EXAM_MODE_CONFIG[mode].questionCount * EXAM_MODE_CONFIG[mode].marksPerCorrect;
    const targetScore = clampDecimal(Number.parseFloat(scoreStr), 0, maxMarks, 0);
    const targetAccuracy = clampInt(Number.parseInt(accStr || '0', 10), 0, 100, 0);
    const cleanSeed = seed.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
    if (cleanSeed.length < 4) return null;
    const challengerName = sanitizeDisplayText(params.get('ep'), 'Friend', 22);

    // Reject tampered signed challenge links
    const sig = params.get('esig');
    if (sig) {
      const modeCode = mode === 'mock' ? 'm' : 's';
      const canonical = `${exCode.toLowerCase()}|${modeCode}|${subjectId}|${cleanSeed}|${challengerName}|${targetScore}|${targetAccuracy}|${negativeMarking ? 1 : 0}`;
      if (!verifyIntegritySeal(canonical, sig, 'exam-ch')) {
        return null;
      }
    }

    return {
      examId,
      subjectId,
      mode,
      negativeMarking,
      seed: cleanSeed,
      challengerName,
      targetScore,
      targetAccuracy,
    };
  } catch {
    return null;
  }
}

export function buildExamRoomInviteUrl(roomCode: string): string {
  if (typeof window === 'undefined') return '';
  const base = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams();
  params.set('exr', roomCode);
  return `${base}?${params.toString()}`;
}

export function parseExamRoomFromQuery(search: string): string | null {
  try {
    const params = new URLSearchParams(search);
    const code = params.get('exr');
    if (code && /^\d{4}$/.test(code.trim())) {
      return code.trim();
    }
    return null;
  } catch {
    return null;
  }
}

export function buildExamRoomWhatsAppUrl(
  roomCode: string,
  hostName: string,
  examId: ExamTargetId,
  lang: Language
): string {
  const url = buildExamRoomInviteUrl(roomCode);
  const examDef = getExamTargetDef(examId);
  const examName = lang === 'bn' ? examDef.labelBn : examDef.labelEn;
  const text =
    lang === 'bn'
      ? `⚔️ লুমেন ১ বনাম ১ পরীক্ষা যুদ্ধ!\n${hostName} আপনাকে ${examName} (১০ প্রশ্ন) লাইভ যুদ্ধে আমন্ত্রণ জানিয়েছেন! রুম কোড: #${roomCode} 👇\n${url}`
      : `⚔️ Lumen 1v1 Exam Battle!\n${hostName} invited you to a live 10-question ${examName} duel! Room Code: #${roomCode} 👇\n${url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildExamBattleSeedUrl(payload: ExamBattleSeedPayload): string {
  if (typeof window === 'undefined') return '';
  const base = `${window.location.origin}${window.location.pathname}`;
  const examCode = getExamTargetDef(payload.examId).shortCode;
  const seed = payload.seed.trim().toUpperCase().slice(0, 12);
  const player = sanitizeDisplayText(payload.challengerName, 'Challenger', 22);
  const correct = clampInt(payload.challengerCorrect, 0, EXAM_BATTLE_QUESTION_COUNT, 0);
  const speedBonus = clampInt(
    payload.challengerSpeedBonus,
    0,
    correct * ANTI_CHEAT_BOUNDS.MAX_EXAM_BATTLE_SPEED_BONUS_PER_Q,
    0
  );
  const score = clampInt(payload.challengerScore, 0, correct * 100 + speedBonus, 0);
  const accuracy = clampInt(payload.challengerAccuracy, 0, 100, 0);
  const timeSec = clampInt(payload.challengerTimeSec, 1, ANTI_CHEAT_BOUNDS.MAX_EXAM_BATTLE_DURATION_SEC, 1);
  const level = clampInt(payload.examLevel, 1, 20, 1);
  const ebd = `${score},${correct},${accuracy},${speedBonus},${timeSec},${level}`;
  const sig = computeIntegritySeal(`${examCode}|${payload.subjectId}|${seed}|${player}|${ebd}`, 'exam-battle');

  const params = new URLSearchParams();
  params.set('exb', examCode);
  params.set('es', seed);
  params.set('ep', player);
  params.set('ebd', ebd);
  params.set('esig', sig);
  if (payload.subjectId !== 'all') {
    params.set('esub', payload.subjectId);
  }
  return `${base}?${params.toString()}`;
}

export function buildExamBattleWhatsAppUrl(
  payload: ExamBattleSeedPayload,
  lang: Language
): string {
  const url = buildExamBattleSeedUrl(payload);
  const examDef = getExamTargetDef(payload.examId);
  const examName = lang === 'bn' ? examDef.labelBn : examDef.labelEn;
  const text =
    lang === 'bn'
      ? `⚔️ লুমেন ১ বনাম ১ পরীক্ষা চ্যালেঞ্জ!\n${payload.challengerName} ${examName}-এ ${payload.challengerScore} পয়েন্ট (${payload.challengerCorrect}/১০ সঠিক) স্কোর করেছেন! একই ১০ প্রশ্নে লড়তে ট্যাপ করুন 👇\n${url}`
      : `⚔️ Lumen 1v1 Exam Battle Challenge!\n${payload.challengerName} scored ${payload.challengerScore} pts (${payload.challengerCorrect}/10 correct) in ${examName}! Compete on the exact same 10 questions 👇\n${url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function parseExamBattleSeedFromQuery(search: string): ExamBattleSeedPayload | null {
  try {
    const trimmed = search.trim();
    if (!trimmed) return null;
    const params = new URLSearchParams(trimmed.startsWith('?') ? trimmed : `?${trimmed}`);
    const exb = params.get('exb');
    const seed = params.get('es');
    const ebd = params.get('ebd');
    if (!exb || !seed || !ebd) return null;

    const examId = CODE_TO_EXAM[exb.toLowerCase()];
    if (!examId) return null;

    const rawSub = params.get('esub') as ExamSubjectId | null;
    const subjectId: ExamSubjectId = rawSub && VALID_SUBJECT_IDS.has(rawSub) ? rawSub : 'all';

    const parts = ebd.split(',').map((n) => Number.parseInt(n, 10));
    if (parts.length < 5 || parts.some((n) => !Number.isFinite(n) || n < 0)) return null;

    const cleanSeed = seed.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
    if (cleanSeed.length < 4) return null;
    const challengerName = sanitizeDisplayText(params.get('ep'), 'Friend', 22);

    const correct = clampInt(parts[1], 0, EXAM_BATTLE_QUESTION_COUNT, 0);
    const speedBonus = clampInt(
      parts[3],
      0,
      correct * ANTI_CHEAT_BOUNDS.MAX_EXAM_BATTLE_SPEED_BONUS_PER_Q,
      0
    );
    const score = clampInt(parts[0], 0, correct * 100 + speedBonus, 0);
    const accuracy = clampInt(parts[2], 0, 100, 0);
    const timeSec = clampInt(parts[4], 1, ANTI_CHEAT_BOUNDS.MAX_EXAM_BATTLE_DURATION_SEC, 1);
    const examLevel = clampInt(parts[5], 1, 20, 1);

    const sig = params.get('esig');
    if (sig) {
      const canonical = `${exb.toLowerCase()}|${subjectId}|${cleanSeed}|${challengerName}|${score},${correct},${accuracy},${speedBonus},${timeSec},${examLevel}`;
      if (!verifyIntegritySeal(canonical, sig, 'exam-battle')) {
        return null;
      }
    }

    return {
      examId,
      subjectId,
      examLevel,
      seed: cleanSeed,
      challengerName,
      challengerScore: score,
      challengerCorrect: correct,
      challengerAccuracy: accuracy,
      challengerSpeedBonus: speedBonus,
      challengerTimeSec: timeSec,
    };
  } catch {
    return null;
  }
}
