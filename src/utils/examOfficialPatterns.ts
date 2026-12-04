import type { ExamQuestion, ExamSubjectId, ExamTargetId } from './examBank';
import { clampDecimal, clampInt, sanitizeDisplayText } from './security';

export type OfficialSectionSubject = 'gk' | 'science' | 'math' | 'reasoning' | 'english';
export type GroupRoomFormat = 'official' | 'rapid';

export interface OfficialExamSection {
  code: 'A' | 'B' | 'C' | 'D';
  subject: OfficialSectionSubject;
  labelEn: string;
  labelBn: string;
  shortEn: string;
  shortBn: string;
  questionCount: number;
  marks: number;
  accentClass: string;
}

export interface OfficialExamPattern {
  examId: ExamTargetId;
  titleEn: string;
  titleBn: string;
  totalQuestions: number;
  totalMarks: number;
  durationSeconds: number;
  marksPerCorrect: number;
  negativePenalty: number;
  sections: readonly OfficialExamSection[];
}

const AGNIVEER_GD_PATTERN: OfficialExamPattern = {
  examId: 'agniveer-gd',
  titleEn: 'Indian Army Agniveer GD — 100-Mark Official Pattern',
  titleBn: 'ভারতীয় সেনা অগ্নিবীর জিডি — ১০০ নম্বরের আসল পরীক্ষা প্যাটার্ন',
  totalQuestions: 50,
  totalMarks: 100,
  durationSeconds: 3600, // 60 minutes
  marksPerCorrect: 2,
  negativePenalty: 0.5,
  sections: [
    {
      code: 'A',
      subject: 'gk',
      labelEn: 'Section A: General Knowledge (GK)',
      labelBn: 'বিভাগ ক: সাধারণ জ্ঞান (GK)',
      shortEn: 'GK',
      shortBn: 'সাধারণ জ্ঞান',
      questionCount: 15,
      marks: 30,
      accentClass: 'text-amber-300',
    },
    {
      code: 'B',
      subject: 'science',
      labelEn: 'Section B: General Science (Phy, Chem, Bio)',
      labelBn: 'বিভাগ খ: সাধারণ বিজ্ঞান (পদার্থ, রসায়ন, জীব)',
      shortEn: 'Science',
      shortBn: 'বিজ্ঞান',
      questionCount: 15,
      marks: 30,
      accentClass: 'text-emerald-300',
    },
    {
      code: 'C',
      subject: 'math',
      labelEn: 'Section C: Mathematics',
      labelBn: 'বিভাগ গ: গণিত',
      shortEn: 'Math',
      shortBn: 'গণিত',
      questionCount: 15,
      marks: 30,
      accentClass: 'text-cyan-300',
    },
    {
      code: 'D',
      subject: 'reasoning',
      labelEn: 'Section D: Logical Reasoning',
      labelBn: 'বিভাগ ঘ: লজিক্যাল রিজনিং',
      shortEn: 'Reasoning',
      shortBn: 'রিজনিং',
      questionCount: 5,
      marks: 10,
      accentClass: 'text-violet-300',
    },
  ],
};

const SSC_GD_PATTERN: OfficialExamPattern = {
  examId: 'ssc-gd',
  titleEn: 'SSC GD Constable — 160-Mark Official CBT Pattern',
  titleBn: 'এসএসসি জিডি কনস্টেবল — ১৬০ নম্বরের আসল CBT প্যাটার্ন',
  totalQuestions: 80,
  totalMarks: 160,
  durationSeconds: 3600, // 60 minutes
  marksPerCorrect: 2,
  negativePenalty: 0.25,
  sections: [
    {
      code: 'A',
      subject: 'gk',
      labelEn: 'Section A: General Knowledge & Awareness',
      labelBn: 'বিভাগ ক: সাধারণ জ্ঞান ও সচেতনতা',
      shortEn: 'GK',
      shortBn: 'সাধারণ জ্ঞান',
      questionCount: 20,
      marks: 40,
      accentClass: 'text-amber-300',
    },
    {
      code: 'B',
      subject: 'math',
      labelEn: 'Section B: Elementary Mathematics',
      labelBn: 'বিভাগ খ: প্রাথমিক গণিত',
      shortEn: 'Math',
      shortBn: 'গণিত',
      questionCount: 20,
      marks: 40,
      accentClass: 'text-cyan-300',
    },
    {
      code: 'C',
      subject: 'reasoning',
      labelEn: 'Section C: General Intelligence & Reasoning',
      labelBn: 'বিভাগ গ: সাধারণ বুদ্ধিমত্তা ও রিজনিং',
      shortEn: 'Reasoning',
      shortBn: 'রিজনিং',
      questionCount: 20,
      marks: 40,
      accentClass: 'text-violet-300',
    },
    {
      code: 'D',
      subject: 'english',
      labelEn: 'Section D: English & Comprehension',
      labelBn: 'বিভাগ ঘ: ইংরেজি ও বোধপরীক্ষণ',
      shortEn: 'English',
      shortBn: 'ইংরেজি',
      questionCount: 20,
      marks: 40,
      accentClass: 'text-sky-300',
    },
  ],
};

const KP_WBP_SECTIONS: readonly OfficialExamSection[] = [
  {
    code: 'A',
    subject: 'gk',
    labelEn: 'Section A: General Awareness & GK',
    labelBn: 'বিভাগ ক: সাধারণ জ্ঞান ও সচেতনতা',
    shortEn: 'GK',
    shortBn: 'সাধারণ জ্ঞান',
    questionCount: 40,
    marks: 40,
    accentClass: 'text-amber-300',
  },
  {
    code: 'B',
    subject: 'math',
    labelEn: 'Section B: Elementary Mathematics',
    labelBn: 'বিভাগ খ: প্রাথমিক গণিত',
    shortEn: 'Math',
    shortBn: 'গণিত',
    questionCount: 30,
    marks: 30,
    accentClass: 'text-cyan-300',
  },
  {
    code: 'C',
    subject: 'reasoning',
    labelEn: 'Section C: Reasoning & Mental Ability',
    labelBn: 'বিভাগ গ: রিজনিং ও মানসিক দক্ষতা',
    shortEn: 'Reasoning',
    shortBn: 'রিজনিং',
    questionCount: 30,
    marks: 30,
    accentClass: 'text-violet-300',
  },
];

export const OFFICIAL_EXAM_PATTERNS: Record<ExamTargetId, OfficialExamPattern> = {
  'agniveer-gd': AGNIVEER_GD_PATTERN,
  'ssc-gd': SSC_GD_PATTERN,
  kp: {
    examId: 'kp',
    titleEn: 'Kolkata Police (KP) Constable — 100-Mark Official Pattern',
    titleBn: 'কলকাতা পুলিশ (KP) কনস্টেবল — ১০০ নম্বরের আসল পরীক্ষা প্যাটার্ন',
    totalQuestions: 100,
    totalMarks: 100,
    durationSeconds: 3600,
    marksPerCorrect: 1,
    negativePenalty: 0.25,
    sections: KP_WBP_SECTIONS,
  },
  wbp: {
    examId: 'wbp',
    titleEn: 'West Bengal Police (WBP) Constable — 100-Mark Official Pattern',
    titleBn: 'পশ্চিমবঙ্গ পুলিশ (WBP) কনস্টেবল — ১০০ নম্বরের আসল পরীক্ষা প্যাটার্ন',
    totalQuestions: 100,
    totalMarks: 100,
    durationSeconds: 3600,
    marksPerCorrect: 1,
    negativePenalty: 0.25,
    sections: KP_WBP_SECTIONS,
  },
  all: {
    ...AGNIVEER_GD_PATTERN,
    examId: 'all',
    titleEn: 'All-in-One Official Full Mock — 100-Mark Unified Pattern',
    titleBn: 'সমন্বিত পূর্ণাঙ্গ মক টেস্ট — ১০০ নম্বরের আসল পরীক্ষা প্যাটার্ন',
  },
};

export function getOfficialExamPattern(examId: ExamTargetId): OfficialExamPattern {
  return OFFICIAL_EXAM_PATTERNS[examId] ?? AGNIVEER_GD_PATTERN;
}

/* ============================================================================
 * SUBJECT-WISE SCORECARD CALCULATION
 * ============================================================================ */

export interface SubjectBreakdownItem {
  code?: 'A' | 'B' | 'C' | 'D';
  subject: OfficialSectionSubject;
  labelEn: string;
  labelBn: string;
  shortEn: string;
  shortBn: string;
  accentClass: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  marks: number;
  maxMarks: number;
  accuracy: number;
}

const SUBJECT_META: Record<
  OfficialSectionSubject,
  { labelEn: string; labelBn: string; shortEn: string; shortBn: string; accentClass: string }
> = {
  gk: {
    labelEn: 'General Knowledge',
    labelBn: 'সাধারণ জ্ঞান',
    shortEn: 'GK',
    shortBn: 'GK',
    accentClass: 'text-amber-300',
  },
  science: {
    labelEn: 'General Science',
    labelBn: 'সাধারণ বিজ্ঞান',
    shortEn: 'Science',
    shortBn: 'বিজ্ঞান',
    accentClass: 'text-emerald-300',
  },
  math: {
    labelEn: 'Mathematics',
    labelBn: 'গণিত',
    shortEn: 'Math',
    shortBn: 'গণিত',
    accentClass: 'text-cyan-300',
  },
  reasoning: {
    labelEn: 'Logical Reasoning',
    labelBn: 'রিজনিং',
    shortEn: 'Reasoning',
    shortBn: 'রিজনিং',
    accentClass: 'text-violet-300',
  },
  english: {
    labelEn: 'English & Comprehension',
    labelBn: 'ইংরেজি ও বোধপরীক্ষণ',
    shortEn: 'English',
    shortBn: 'ইংরেজি',
    accentClass: 'text-sky-300',
  },
};

export function computeSubjectWiseBreakdown(params: {
  questions: ExamQuestion[];
  selections: ReadonlyMap<number, number>;
  marksPerCorrect: number;
  negativePenalty: number;
  negativeMarking: boolean;
  officialPattern?: OfficialExamPattern | null;
}): SubjectBreakdownItem[] {
  const {
    questions,
    selections,
    marksPerCorrect,
    negativePenalty,
    negativeMarking,
    officialPattern,
  } = params;

  const subjectOrder: OfficialSectionSubject[] = officialPattern
    ? officialPattern.sections.map((s) => s.subject)
    : (['gk', 'science', 'math', 'reasoning', 'english'] as OfficialSectionSubject[]).filter((sub) =>
        questions.some((q) => q.subject === sub)
      );

  const items: SubjectBreakdownItem[] = [];

  for (const sub of subjectOrder) {
    const secDef = officialPattern?.sections.find((s) => s.subject === sub);
    const meta = SUBJECT_META[sub];
    let totalQuestions = 0;
    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;

    questions.forEach((q, idx) => {
      if (q.subject !== sub) return;
      totalQuestions += 1;
      const chosen = selections.get(idx);
      if (chosen === undefined) {
        skippedCount += 1;
      } else if (chosen === q.correctIndex) {
        correctCount += 1;
      } else {
        wrongCount += 1;
      }
    });

    if (totalQuestions === 0) continue;

    const rawMarks =
      correctCount * marksPerCorrect - (negativeMarking ? wrongCount * negativePenalty : 0);
    const marks = Math.max(0, Math.round(rawMarks * 100) / 100);
    const maxMarks = Math.round(totalQuestions * marksPerCorrect * 100) / 100;
    const answered = correctCount + wrongCount;
    const accuracy = answered > 0 ? Math.round((correctCount / answered) * 100) : 0;

    items.push({
      code: secDef?.code,
      subject: sub,
      labelEn: secDef?.labelEn ?? meta.labelEn,
      labelBn: secDef?.labelBn ?? meta.labelBn,
      shortEn: secDef?.shortEn ?? meta.shortEn,
      shortBn: secDef?.shortBn ?? meta.shortBn,
      accentClass: secDef?.accentClass ?? meta.accentClass,
      totalQuestions,
      correctCount,
      wrongCount,
      skippedCount,
      marks,
      maxMarks,
      accuracy,
    });
  }

  return items;
}

/* ============================================================================
 * MULTI-PLAYER GROUP EXAM ROOM (2 TO 30 CANDIDATES) PROTOCOL & ANTI-CHEAT
 * ============================================================================ */

export const MAX_GROUP_ROOM_PARTICIPANTS = 30;

export interface GroupSubjectScore {
  subject: OfficialSectionSubject;
  marks: number;
  maxMarks: number;
  correct: number;
  total: number;
}

export interface GroupParticipantSnapshot {
  id: string;
  name: string;
  isHost: boolean;
  score: number;
  maxMarks: number;
  correctCount: number;
  wrongCount: number;
  answeredCount: number;
  totalQuestions: number;
  accuracy: number;
  speedBonus: number;
  timeTakenSec: number;
  finished: boolean;
  subjectScores: GroupSubjectScore[];
}

export type GroupExamPeerMessage =
  | {
      type: 'GROUP_HELLO';
      participantId: string;
      name: string;
    }
  | {
      type: 'GROUP_ROSTER';
      roomCode: string;
      examId: ExamTargetId;
      subjectId: ExamSubjectId;
      roomFormat: GroupRoomFormat;
      examLevel: number;
      negativeMarking: boolean;
      started: boolean;
      participants: GroupParticipantSnapshot[];
    }
  | {
      type: 'GROUP_START';
      seed: string;
      examId: ExamTargetId;
      subjectId: ExamSubjectId;
      roomFormat: GroupRoomFormat;
      examLevel: number;
      negativeMarking: boolean;
      participants: GroupParticipantSnapshot[];
    }
  | {
      type: 'GROUP_PROGRESS';
      participantId: string;
      score: number;
      maxMarks: number;
      correctCount: number;
      wrongCount: number;
      answeredCount: number;
      totalQuestions: number;
      accuracy: number;
      speedBonus: number;
      timeTakenSec: number;
      finished: boolean;
      subjectScores: GroupSubjectScore[];
    }
  | {
      type: 'GROUP_LEADERBOARD';
      participants: GroupParticipantSnapshot[];
    }
  | {
      type: 'GROUP_ROOM_FULL';
    };

export function sortGroupLeaderboard(
  list: GroupParticipantSnapshot[]
): GroupParticipantSnapshot[] {
  return [...list].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    if (a.timeTakenSec !== b.timeTakenSec) return a.timeTakenSec - b.timeTakenSec;
    return a.name.localeCompare(b.name);
  });
}

const VALID_EXAM_IDS = new Set<ExamTargetId>(['all', 'ssc-gd', 'agniveer-gd', 'kp', 'wbp']);
const VALID_SUBJECT_IDS = new Set<ExamSubjectId>(['all', 'gk', 'math', 'reasoning', 'science']);
const VALID_SECTION_SUBJECTS = new Set<OfficialSectionSubject>([
  'gk',
  'science',
  'math',
  'reasoning',
  'english',
]);

function sanitizeSubjectScores(raw: unknown): GroupSubjectScore[] {
  if (!Array.isArray(raw)) return [];
  const out: GroupSubjectScore[] = [];
  for (const item of raw.slice(0, 5)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    if (typeof obj.subject !== 'string' || !VALID_SECTION_SUBJECTS.has(obj.subject as OfficialSectionSubject)) {
      continue;
    }
    const total = clampInt(obj.total, 0, 100, 0);
    const correct = clampInt(obj.correct, 0, total, 0);
    const maxMarks = clampDecimal(obj.maxMarks, 0, 200, 0);
    const marks = clampDecimal(obj.marks, 0, maxMarks, 0);
    out.push({
      subject: obj.subject as OfficialSectionSubject,
      marks,
      maxMarks,
      correct,
      total,
    });
  }
  return out;
}

function sanitizeParticipant(raw: unknown): GroupParticipantSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Record<string, unknown>;
  const id = sanitizeDisplayText(p.id, '', 32);
  if (!id) return null;
  const totalQuestions = clampInt(p.totalQuestions, 1, 120, 50);
  const maxMarks = clampDecimal(p.maxMarks, 10, 2000, 100);
  const correctCount = clampInt(p.correctCount, 0, totalQuestions, 0);
  const wrongCount = clampInt(p.wrongCount, 0, totalQuestions - correctCount, 0);
  const answeredCount = clampInt(p.answeredCount, correctCount + wrongCount, totalQuestions, correctCount + wrongCount);
  const score = clampDecimal(p.score, 0, maxMarks, 0);
  const accuracy = clampInt(p.accuracy, 0, 100, 0);
  const speedBonus = clampInt(p.speedBonus, 0, 500, 0);
  const timeTakenSec = clampInt(p.timeTakenSec, 0, 4200, 0);

  return {
    id,
    name: sanitizeDisplayText(p.name, 'Candidate', 24),
    isHost: Boolean(p.isHost),
    score,
    maxMarks,
    correctCount,
    wrongCount,
    answeredCount,
    totalQuestions,
    accuracy,
    speedBonus,
    timeTakenSec,
    finished: Boolean(p.finished),
    subjectScores: sanitizeSubjectScores(p.subjectScores),
  };
}

/**
 * Strictly validates and clamps incoming Multi-Player Group Exam Room messages
 * to prevent score spoofing, invalid seeds, or oversized payloads.
 */
export function validateGroupExamPeerMessage(
  raw: unknown,
  receiverRole: 'host' | 'guest'
): GroupExamPeerMessage | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const type = obj.type;
  if (typeof type !== 'string') return null;

  if (type === 'GROUP_HELLO') {
    if (receiverRole !== 'host') return null;
    const participantId = sanitizeDisplayText(obj.participantId, '', 32);
    if (!participantId) return null;
    return {
      type: 'GROUP_HELLO',
      participantId,
      name: sanitizeDisplayText(obj.name, 'Candidate', 24),
    };
  }

  if (type === 'GROUP_PROGRESS') {
    if (receiverRole !== 'host') return null;
    const participantId = sanitizeDisplayText(obj.participantId, '', 32);
    if (!participantId) return null;
    const totalQuestions = clampInt(obj.totalQuestions, 1, 120, 50);
    const maxMarks = clampDecimal(obj.maxMarks, 10, 2000, 100);
    const correctCount = clampInt(obj.correctCount, 0, totalQuestions, 0);
    const wrongCount = clampInt(obj.wrongCount, 0, totalQuestions - correctCount, 0);
    const answeredCount = clampInt(
      obj.answeredCount,
      correctCount + wrongCount,
      totalQuestions,
      correctCount + wrongCount
    );
    const score = clampDecimal(obj.score, 0, maxMarks, 0);
    const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
    const speedBonus = clampInt(obj.speedBonus, 0, 500, 0);
    const timeTakenSec = clampInt(obj.timeTakenSec, 0, 4200, 0);
    return {
      type: 'GROUP_PROGRESS',
      participantId,
      score,
      maxMarks,
      correctCount,
      wrongCount,
      answeredCount,
      totalQuestions,
      accuracy,
      speedBonus,
      timeTakenSec,
      finished: Boolean(obj.finished),
      subjectScores: sanitizeSubjectScores(obj.subjectScores),
    };
  }

  if (type === 'GROUP_ROSTER') {
    if (receiverRole !== 'guest') return null;
    const examId =
      typeof obj.examId === 'string' && VALID_EXAM_IDS.has(obj.examId as ExamTargetId)
        ? (obj.examId as ExamTargetId)
        : 'agniveer-gd';
    const subjectId =
      typeof obj.subjectId === 'string' && VALID_SUBJECT_IDS.has(obj.subjectId as ExamSubjectId)
        ? (obj.subjectId as ExamSubjectId)
        : 'all';
    const roomFormat: GroupRoomFormat = obj.roomFormat === 'rapid' ? 'rapid' : 'official';
    const participants = Array.isArray(obj.participants)
      ? obj.participants
          .slice(0, MAX_GROUP_ROOM_PARTICIPANTS)
          .map(sanitizeParticipant)
          .filter((p): p is GroupParticipantSnapshot => p !== null)
      : [];
    return {
      type: 'GROUP_ROSTER',
      roomCode: sanitizeDisplayText(obj.roomCode, '', 8),
      examId,
      subjectId,
      roomFormat,
      examLevel: clampInt(obj.examLevel, 1, 20, 1),
      negativeMarking: Boolean(obj.negativeMarking),
      started: Boolean(obj.started),
      participants,
    };
  }

  if (type === 'GROUP_START') {
    if (receiverRole !== 'guest') return null;
    const rawSeed = typeof obj.seed === 'string' ? obj.seed.trim().toUpperCase() : '';
    const seed = rawSeed.replace(/[^A-Z0-9]/g, '').slice(0, 12);
    if (seed.length < 4) return null;
    const examId =
      typeof obj.examId === 'string' && VALID_EXAM_IDS.has(obj.examId as ExamTargetId)
        ? (obj.examId as ExamTargetId)
        : 'agniveer-gd';
    const subjectId =
      typeof obj.subjectId === 'string' && VALID_SUBJECT_IDS.has(obj.subjectId as ExamSubjectId)
        ? (obj.subjectId as ExamSubjectId)
        : 'all';
    const roomFormat: GroupRoomFormat = obj.roomFormat === 'rapid' ? 'rapid' : 'official';
    const participants = Array.isArray(obj.participants)
      ? obj.participants
          .slice(0, MAX_GROUP_ROOM_PARTICIPANTS)
          .map(sanitizeParticipant)
          .filter((p): p is GroupParticipantSnapshot => p !== null)
      : [];
    return {
      type: 'GROUP_START',
      seed,
      examId,
      subjectId,
      roomFormat,
      examLevel: clampInt(obj.examLevel, 1, 20, 1),
      negativeMarking: Boolean(obj.negativeMarking),
      participants,
    };
  }

  if (type === 'GROUP_LEADERBOARD') {
    if (receiverRole !== 'guest') return null;
    const participants = Array.isArray(obj.participants)
      ? obj.participants
          .slice(0, MAX_GROUP_ROOM_PARTICIPANTS)
          .map(sanitizeParticipant)
          .filter((p): p is GroupParticipantSnapshot => p !== null)
      : [];
    return {
      type: 'GROUP_LEADERBOARD',
      participants,
    };
  }

  if (type === 'GROUP_ROOM_FULL' && receiverRole === 'guest') {
    return { type: 'GROUP_ROOM_FULL' };
  }

  return null;
}
