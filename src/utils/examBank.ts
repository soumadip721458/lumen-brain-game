import { ExamStats, Language } from '../types/game';
import { SeededRandom, generateSeedCode } from './rng';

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
    const arr = Array.from(ids).slice(-400);
    window.localStorage.setItem(SEEN_EXAM_QUESTIONS_KEY, JSON.stringify(arr));
  } catch {
    // Ignore storage quota / private browsing errors
  }
}

export function markExamQuestionsSeen(questionIds: string[]): void {
  const staticIds = questionIds.filter((id) => !id.startsWith('proc-'));
  if (staticIds.length === 0) return;
  const current = getSeenExamQuestionIds();
  let changed = false;
  for (const id of staticIds) {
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

function generateProceduralMathQuestions(
  rng: SeededRandom,
  count: number,
  difficulty: ExamDifficulty
): ExamQuestion[] {
  const out: ExamQuestion[] = [];
  const allExams: Exclude<ExamTargetId, 'all'>[] = ['ssc-gd', 'agniveer-gd', 'kp', 'wbp'];

  for (let i = 0; i < count; i++) {
    const kind = i % 6;

    if (kind === 0) {
      // Percentage (scales from single-step to multi-step increase/decrease)
      if (difficulty === 'hard') {
        const base = rng.pick([400, 500, 600, 800, 1000, 1200]);
        const p1 = rng.pick([10, 20, 25]);
        const p2 = rng.pick([10, 20]);
        const after1 = base + (base * p1) / 100;
        const ans = after1 - (after1 * p2) / 100;
        const d = buildDistractors(rng, ans, [-40, -20, 20, 40, 60]);
        out.push({
          id: `proc-math-pct-h-${i}`,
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
        });
      } else {
        const pct =
          difficulty === 'moderate'
            ? rng.pick([15, 35, 45, 55, 65, 75])
            : rng.pick([10, 20, 25, 30, 40, 50]);
        const base = rng.pick([120, 160, 240, 280, 320, 360, 440, 520, 600, 800]);
        const ans = (pct * base) / 100;
        const d = buildDistractors(rng, ans, [-20, -10, 10, 15, 20, 30]);
        out.push({
          id: `proc-math-pct-${i}`,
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
        });
      }
    } else if (kind === 1) {
      // Profit & Loss
      if (difficulty === 'hard') {
        const cp = rng.pick([400, 500, 600, 800, 1000]);
        const profitPct = rng.pick([15, 20, 25, 30]);
        const sp = cp + (cp * profitPct) / 100;
        const d = buildDistractors(rng, cp, [-100, -50, 50, 100, 150]);
        const opts = d.options.map((v) => `₹${v}`) as [string, string, string, string];
        out.push({
          id: `proc-math-pl-h-${i}`,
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
        });
      } else {
        const cp = rng.pick([200, 250, 400, 500, 600, 800]);
        const profitPct = rng.pick([10, 15, 20, 25, 30]);
        const sp = cp + (cp * profitPct) / 100;
        const d = buildDistractors(rng, profitPct, [-5, 5, 10, -10, 15], '%');
        out.push({
          id: `proc-math-pl-${i}`,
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
        });
      }
    } else if (kind === 2) {
      // Simple / Compound Interest
      if (difficulty === 'hard') {
        const p = rng.pick([1000, 2000, 3000, 4000, 5000]);
        const r = rng.pick([10, 20]);
        const eff = r * 2 + (r * r) / 100;
        const ci = (p * eff) / 100;
        const d = buildDistractors(rng, ci, [-60, -40, 40, 60, 100]);
        const opts = d.options.map((v) => `₹${v}`) as [string, string, string, string];
        out.push({
          id: `proc-math-ci-h-${i}`,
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
        });
      } else {
        const p = rng.pick([1000, 1500, 2000, 2500, 3000, 4000, 5000]);
        const r = rng.pick([4, 5, 6, 8, 10, 12]);
        const t = difficulty === 'moderate' ? rng.pick([3, 4, 5]) : rng.pick([2, 3]);
        const si = (p * r * t) / 100;
        const d = buildDistractors(rng, si, [-100, -50, 50, 100, 150, 200]);
        const opts = d.options.map((v) => `₹${v}`) as [string, string, string, string];
        out.push({
          id: `proc-math-si-${i}`,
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
        });
      }
    } else if (kind === 3) {
      // Train Speed & Distance (scales from pole to platform crossing)
      const kmh = rng.pick([36, 54, 72, 90, 108]);
      const mps = (kmh * 5) / 18;
      if (difficulty === 'hard' || difficulty === 'moderate') {
        const trainLen = rng.pick([120, 150, 180, 200]);
        const secs = rng.pick([12, 15, 18, 20, 24]);
        const totalDist = mps * secs;
        const platformLen = totalDist - trainLen;
        if (platformLen >= 60) {
          const d = buildDistractors(rng, platformLen, [-40, -20, 20, 40, 60]);
          out.push({
            id: `proc-math-plt-${i}`,
            subject: 'math',
            difficulty,
            exams: allExams,
            questionEn: `A ${trainLen} m long train running at ${kmh} km/h crosses a platform in ${secs} seconds. Find the length of the platform.`,
            questionBn: `${trainLen} মিটার দীর্ঘ একটি ট্রেন ঘণ্টায় ${kmh} কিমি বেগে ${secs} সেকেন্ডে একটি প্ল্যাটফর্ম অতিক্রম করে। প্ল্যাটফর্মের দৈর্ঘ্য কত?`,
            optionsEn: d.options.map((v) => `${v} m`) as [string, string, string, string],
            optionsBn: d.options.map((v) => `${v} মিটার`) as [string, string, string, string],
            correctIndex: d.correctIndex,
            explanationEn: `Speed = ${kmh} × 5/18 = ${mps} m/s. Total Distance = ${mps} × ${secs} = ${totalDist} m. Platform = ${totalDist} − ${trainLen} = ${platformLen} m.`,
            explanationBn: `বেগ = ${kmh} × ৫/১৮ = ${mps} মি/সে। মোট দূরত্ব = ${mps} × ${secs} = ${totalDist} মিটার। প্ল্যাটফর্ম = ${totalDist} − ${trainLen} = ${platformLen} মিটার।`,
          });
          continue;
        }
      }
      const secs = rng.pick([6, 8, 10, 12, 15]);
      const length = mps * secs;
      const d = buildDistractors(rng, length, [-30, -20, 20, 30, 40, 50]);
      out.push({
        id: `proc-math-trn-${i}`,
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
      });
    } else if (kind === 4) {
      // Time & Work
      const pairs: Array<[number, number, number]> =
        difficulty === 'hard'
          ? [
              [15, 30, 10],
              [18, 36, 12],
              [24, 40, 15],
              [20, 30, 12],
              [12, 36, 9],
            ]
          : [
              [10, 15, 6],
              [12, 24, 8],
              [6, 12, 4],
              [15, 30, 10],
            ];
      const [a, b, together] = rng.pick(pairs);
      const d = buildDistractors(rng, together, [-2, -1, 1, 2, 3, 4]);
      out.push({
        id: `proc-math-tw-${i}`,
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
      });
    } else {
      // Ratio & Proportion
      const a = rng.pick([2, 3, 4, 5]);
      const b = rng.pick([3, 5, 7]);
      const unit =
        difficulty === 'hard'
          ? rng.pick([75, 95, 115, 125, 140])
          : rng.pick([40, 50, 60, 80, 100]);
      const total = (a + b) * unit;
      const diffOrLarge = difficulty === 'hard' ? Math.abs(b - a) * unit || unit : Math.max(a, b) * unit;
      const askDiff = difficulty === 'hard' && a !== b;
      const d = buildDistractors(rng, diffOrLarge, [-unit, unit, -40, 40, 80]);
      const opts = d.options.map((v) => `₹${v}`) as [string, string, string, string];

      out.push({
        id: `proc-math-rat-${i}`,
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
      });
    }
  }

  return out;
}

function generateProceduralReasoningQuestions(
  rng: SeededRandom,
  count: number,
  difficulty: ExamDifficulty
): ExamQuestion[] {
  const out: ExamQuestion[] = [];
  const allExams: Exclude<ExamTargetId, 'all'>[] = ['ssc-gd', 'agniveer-gd', 'kp', 'wbp'];

  for (let i = 0; i < count; i++) {
    const kind = i % 3;

    if (kind === 0) {
      if (difficulty === 'hard') {
        // Hard: Multiply by 2 + k series
        const start = rng.int(2, 6);
        const addK = rng.pick([1, 2, 3]);
        const seq = [start];
        for (let k = 0; k < 4; k++) {
          seq.push(seq[seq.length - 1] * 2 + addK);
        }
        const nextVal = seq[seq.length - 1] * 2 + addK;
        const d = buildDistractors(rng, nextVal, [-6, -2, 2, 4, 8]);
        out.push({
          id: `proc-rsn-ser-h-${i}`,
          subject: 'reasoning',
          difficulty: 'hard',
          exams: allExams,
          questionEn: `Find the missing number in the series: ${seq.join(', ')}, ?`,
          questionBn: `সংখ্যা শ্রেণিটির পরবর্তী পদ নির্ণয় করুন: ${seq.join(', ')}, ?`,
          optionsEn: d.options,
          optionsBn: d.options,
          correctIndex: d.correctIndex,
          explanationEn: `Pattern: (Previous × 2) + ${addK}. Therefore (${seq[seq.length - 1]} × 2) + ${addK} = ${nextVal}.`,
          explanationBn: `নিয়ম: (পূর্ববর্তী সংখ্যা × ২) + ${addK}। তাই (${seq[seq.length - 1]} × ২) + ${addK} = ${nextVal}।`,
        });
      } else {
        // Basic/Moderate: Increasing-difference Number Series
        const start = rng.int(3, 18);
        const baseDiff = rng.int(3, 8);
        const stepInc = difficulty === 'moderate' ? rng.pick([3, 4, 5]) : rng.pick([1, 2]);
        const seq = [start];
        let diff = baseDiff;
        for (let k = 0; k < 4; k++) {
          seq.push(seq[seq.length - 1] + diff);
          diff += stepInc;
        }
        const nextVal = seq[seq.length - 1] + diff;
        const d = buildDistractors(rng, nextVal, [-4, -2, 2, 4, 6]);
        out.push({
          id: `proc-rsn-ser-${i}`,
          subject: 'reasoning',
          difficulty,
          exams: allExams,
          questionEn: `Complete the number series: ${seq.join(', ')}, ?`,
          questionBn: `সংখ্যা শ্রেণিটি সম্পূর্ণ করুন: ${seq.join(', ')}, ?`,
          optionsEn: d.options,
          optionsBn: d.options,
          correctIndex: d.correctIndex,
          explanationEn: `Differences increase by +${stepInc} each step (+${baseDiff}, +${baseDiff + stepInc}, +${baseDiff + stepInc * 2}, +${baseDiff + stepInc * 3}, +${diff}). So ${seq[seq.length - 1]} + ${diff} = ${nextVal}.`,
          explanationBn: `প্রতি ধাপে পার্থক্য +${stepInc} করে বাড়ছে (+${baseDiff}, +${baseDiff + stepInc}, +${baseDiff + stepInc * 2}, +${baseDiff + stepInc * 3}, +${diff})। তাই ${seq[seq.length - 1]} + ${diff} = ${nextVal}।`,
        });
      }
    } else if (kind === 1) {
      // Direction Sense with Pythagoras triple
      const triples: Array<[number, number, number]> =
        difficulty === 'hard'
          ? [
              [8, 15, 17],
              [9, 12, 15],
              [7, 24, 25],
              [5, 12, 13],
            ]
          : [
              [3, 4, 5],
              [6, 8, 10],
              [5, 12, 13],
            ];
      const [north, east, hyp] = rng.pick(triples);
      const d = buildDistractors(rng, hyp, [-2, -1, 1, 2, 3, 4]);
      out.push({
        id: `proc-rsn-dir-${i}`,
        subject: 'reasoning',
        difficulty,
        exams: allExams,
        questionEn: `A runner walks ${north} km North, then turns right and walks ${east} km East. How far is the runner from the starting point?`,
        questionBn: `একজন ব্যক্তি প্রথমে উত্তর দিকে ${north} কিমি গেলেন, তারপর ডানদিকে ঘুরে পূর্ব দিকে ${east} কিমি হাঁটলেন। শুরু স্থান থেকে তার সোজাসুজি দূরত্ব কত?`,
        optionsEn: d.options.map((v) => `${v} km`) as [string, string, string, string],
        optionsBn: d.options.map((v) => `${v} কিমি`) as [string, string, string, string],
        correctIndex: d.correctIndex,
        explanationEn: `Using Pythagoras theorem: √(${north}² + ${east}²) = √(${north * north} + ${east * east}) = √${hyp * hyp} = ${hyp} km.`,
        explanationBn: `পিথাগোরাসের উপপাদ্য অনুযায়ী: √(${north}² + ${east}²) = √(${north * north} + ${east * east}) = √${hyp * hyp} = ${hyp} কিমি।`,
      });
    } else {
      // Letter Coding (Basic: +1, Moderate: +2, Hard: +3)
      const words = ['ARMY', 'LION', 'STAR', 'MIND', 'GOLD', 'FIRE', 'HERO', 'CAMP', 'BOLT', 'WING'];
      const word = rng.pick(words);
      const shift = difficulty === 'hard' ? 3 : difficulty === 'moderate' ? 2 : 1;
      const encode = (w: string, s: number) =>
        w
          .split('')
          .map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + s) % 26) + 65))
          .join('');
      const sampleWord = rng.pick(words.filter((w) => w !== word));
      const sampleCode = encode(sampleWord, shift);
      const answerCode = encode(word, shift);
      const fake1 = encode(word, shift + 1);
      const fake2 = encode(word, shift === 1 ? 25 : shift - 1);
      const fake3 =
        answerCode.slice(0, 3) +
        String.fromCharCode(((answerCode.charCodeAt(3) - 65 + 2) % 26) + 65);
      const allOpts = rng.shuffle([answerCode, fake1, fake2, fake3]) as [
        string,
        string,
        string,
        string,
      ];
      const correctIndex = allOpts.indexOf(answerCode);

      out.push({
        id: `proc-rsn-cod-${i}`,
        subject: 'reasoning',
        difficulty,
        exams: allExams,
        questionEn: `In a certain code language, "${sampleWord}" is written as "${sampleCode}". How is "${word}" written in that code?`,
        questionBn: `একটি সাংকেতিক ভাষায় "${sampleWord}"-কে "${sampleCode}" লেখা হলে, "${word}"-কে কীভাবে লেখা হবে?`,
        optionsEn: allOpts,
        optionsBn: allOpts,
        correctIndex,
        explanationEn: `Each letter shifts forward by +${shift} in the alphabet (${sampleWord} → ${sampleCode}). Applying +${shift} to ${word} gives ${answerCode}.`,
        explanationBn: `ইংরেজি বর্ণমালায় প্রতিটি অক্ষর +${shift} ঘর এগিয়ে গেছে (${sampleWord} → ${sampleCode})। তাই ${word}-এ +${shift} যোগ করলে হয় ${answerCode}।`,
      });
    }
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
 * - Zero-repetition filtering via `lumen_seen_exam_questions` (in solo mode; resets category once 90%+ seen)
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
    `exam-v2:${examId}:${subjectId}:${mode}:lv${examLevel}:${seed}`
  );
  const neededCount = questionCountOverride ?? EXAM_MODE_CONFIG[mode].questionCount;

  // Dynamic math & reasoning questions scaled to the active Exam Level
  const procMath = generateProceduralMathQuestions(rng, 16, targetDifficulty);
  const procReasoning = generateProceduralReasoningQuestions(rng, 12, targetDifficulty);

  // Zero-repetition handling for curated questions (solo mode only so 1v1 seeds stay 100% identical)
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
      // 90%+ of this category completed -> clear this category's seen IDs for a fresh cycle
      const nextSeen = new Set(seenIds);
      for (const q of categoryCurated) {
        nextSeen.delete(q.id);
      }
      saveSeenExamQuestionIds(nextSeen);
      seenIds = nextSeen;
    }
  }

  const allPool = [...CURATED_QUESTIONS, ...procMath, ...procReasoning];
  const subjectPool =
    subjectId === 'all' ? allPool : allPool.filter((q) => q.subject === subjectId);

  // Rank candidates: Unseen first -> Target Exam match -> Closest Difficulty -> Shuffled order
  const shuffledPool = rng.shuffle(subjectPool);
  const prioritized = [...shuffledPool].sort((a, b) => {
    const aSeen = avoidSeen && !a.id.startsWith('proc-') && seenIds.has(a.id) ? 1 : 0;
    const bSeen = avoidSeen && !b.id.startsWith('proc-') && seenIds.has(b.id) ? 1 : 0;
    if (aSeen !== bSeen) return aSeen - bSeen;

    const aExamMatch = examId === 'all' || a.exams.includes(examId) ? 0 : 1;
    const bExamMatch = examId === 'all' || b.exams.includes(examId) ? 0 : 1;
    if (aExamMatch !== bExamMatch) return aExamMatch - bExamMatch;

    const aDiffDist = difficultyDistance(a.difficulty, targetDifficulty);
    const bDiffDist = difficultyDistance(b.difficulty, targetDifficulty);
    return aDiffDist - bDiffDist;
  });

  let selected: ExamQuestion[] = [];

  if (subjectId === 'all') {
    const weights: Record<CoreSubjectId, number> =
      examId === 'agniveer-gd'
        ? { gk: 0.25, science: 0.35, math: 0.25, reasoning: 0.15 }
        : examId === 'kp' || examId === 'wbp'
          ? { gk: 0.35, math: 0.25, reasoning: 0.25, science: 0.15 }
          : { gk: 0.3, math: 0.25, reasoning: 0.25, science: 0.2 };

    const bySubject: Record<CoreSubjectId, ExamQuestion[]> = {
      gk: prioritized.filter((q) => q.subject === 'gk'),
      math: prioritized.filter((q) => q.subject === 'math'),
      reasoning: prioritized.filter((q) => q.subject === 'reasoning'),
      science: prioritized.filter((q) => q.subject === 'science'),
    };

    const usedIds = new Set<string>();
    const subjectsOrder: CoreSubjectId[] = ['gk', 'math', 'reasoning', 'science'];

    for (const sub of subjectsOrder) {
      const targetSubCount = Math.max(1, Math.round(neededCount * weights[sub]));
      for (const q of bySubject[sub]) {
        if (selected.length >= neededCount) break;
        if (selected.filter((s) => s.subject === sub).length >= targetSubCount) break;
        if (!usedIds.has(q.id)) {
          usedIds.add(q.id);
          selected.push(q);
        }
      }
    }

    for (const q of prioritized) {
      if (selected.length >= neededCount) break;
      if (!usedIds.has(q.id)) {
        usedIds.add(q.id);
        selected.push(q);
      }
    }

    selected = rng.shuffle(selected);
  } else {
    selected = prioritized.slice(0, neededCount);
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
  const params = new URLSearchParams();
  params.set('ex', examCode);
  params.set('em', payload.mode === 'mock' ? 'm' : 's');
  params.set('es', payload.seed.trim().toUpperCase().slice(0, 12) || generateSeedCode());
  params.set('ep', payload.challengerName.trim().slice(0, 22) || 'Aspirant');
  params.set('esc', `${payload.targetScore},${payload.targetAccuracy}`);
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
    const targetScore = Number.parseFloat(scoreStr);
    const targetAccuracy = Number.parseInt(accStr || '0', 10);

    return {
      examId,
      subjectId,
      mode,
      negativeMarking,
      seed: seed.trim().toUpperCase().slice(0, 12),
      challengerName: (params.get('ep') || 'Friend').trim().slice(0, 22) || 'Friend',
      targetScore: Number.isFinite(targetScore)
        ? Math.max(0, Math.round(targetScore * 100) / 100)
        : 0,
      targetAccuracy: Number.isFinite(targetAccuracy)
        ? Math.max(0, Math.min(100, targetAccuracy))
        : 0,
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
  const params = new URLSearchParams();
  params.set('exb', getExamTargetDef(payload.examId).shortCode);
  params.set('es', payload.seed.trim().toUpperCase().slice(0, 12));
  params.set('ep', payload.challengerName.trim().slice(0, 22) || 'Challenger');
  params.set(
    'ebd',
    `${Math.round(payload.challengerScore)},${payload.challengerCorrect},${payload.challengerAccuracy},${payload.challengerSpeedBonus},${payload.challengerTimeSec},${payload.examLevel}`
  );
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

    return {
      examId,
      subjectId,
      examLevel: Number.isFinite(parts[5]) && parts[5] >= 1 ? parts[5] : 1,
      seed: seed.trim().toUpperCase().slice(0, 12),
      challengerName: (params.get('ep') || 'Friend').trim().slice(0, 22) || 'Friend',
      challengerScore: parts[0],
      challengerCorrect: Math.min(10, parts[1]),
      challengerAccuracy: Math.min(100, parts[2]),
      challengerSpeedBonus: parts[3],
      challengerTimeSec: parts[4],
    };
  } catch {
    return null;
  }
}
