import type { ExamDifficulty, ExamQuestion, ExamTargetId } from './examBank';

export type GkTopicId =
  | 'all'
  | 'current-affairs-2026'
  | 'rivers-dams'
  | 'states-capitals'
  | 'countries-currencies'
  | 'ancient-medieval-history'
  | 'freedom-movement'
  | 'geography-parks'
  | 'west-bengal-gk'
  | 'constitution-polity'
  | 'economy-plans'
  | 'awards-honours'
  | 'sports-trophies'
  | 'books-authors'
  | 'important-days'
  | 'art-culture-festivals'
  | 'defence-space-computer';

export type CoreGkTopicId = Exclude<GkTopicId, 'all'>;

export interface GkTopicDef {
  id: GkTopicId;
  labelEn: string;
  labelBn: string;
}

export const GK_TOPICS: readonly GkTopicDef[] = [
  { id: 'all', labelEn: 'All GK Topics (Mixed)', labelBn: 'সব GK টপিক একসাথে (মিক্সড)' },
  {
    id: 'current-affairs-2026',
    labelEn: 'Current Affairs (2026)',
    labelBn: 'সাম্প্রতিক ঘটনাবলী (২০২৬)',
  },
  { id: 'rivers-dams', labelEn: 'Indian Rivers & Dams', labelBn: 'ভারতের নদ-নদী ও বাঁধ' },
  {
    id: 'states-capitals',
    labelEn: 'States, Capitals & Governors',
    labelBn: 'রাজ্য, রাজধানী ও মুখ্যমন্ত্রী',
  },
  {
    id: 'countries-currencies',
    labelEn: 'Countries, Capitals & Currencies',
    labelBn: 'দেশ, রাজধানী ও মুদ্রা',
  },
  {
    id: 'ancient-medieval-history',
    labelEn: 'Indian History (Ancient & Medieval)',
    labelBn: 'ভারতের ইতিহাস (প্রাচীন ও মধ্যযুগ)',
  },
  {
    id: 'freedom-movement',
    labelEn: 'Indian Freedom Movement (Modern History)',
    labelBn: 'স্বাধীনতা সংগ্রাম (আধুনিক ইতিহাস)',
  },
  {
    id: 'geography-parks',
    labelEn: 'Indian Geography & National Parks',
    labelBn: 'ভারতের ভূগোল ও জাতীয় উদ্যান',
  },
  { id: 'west-bengal-gk', labelEn: 'West Bengal Special GK', labelBn: 'পশ্চিমবঙ্গের সাধারণ জ্ঞান' },
  {
    id: 'constitution-polity',
    labelEn: 'Indian Constitution & Polity',
    labelBn: 'ভারতের সংবিধান ও রাজনীতি',
  },
  {
    id: 'economy-plans',
    labelEn: 'Indian Economy & Five-Year Plans',
    labelBn: 'ভারতের অর্থনীতি ও পঞ্চবার্ষিকী পরিকল্পনা',
  },
  {
    id: 'awards-honours',
    labelEn: 'Awards & Honours (Nobel, Bharat Ratna)',
    labelBn: 'পুরস্কার ও সম্মাননা',
  },
  { id: 'sports-trophies', labelEn: 'Sports, Cups & Trophies', labelBn: 'খেলাধুলা ও কাপ-ট্রফি' },
  { id: 'books-authors', labelEn: 'Books & Authors', labelBn: 'বিখ্যাত বই ও লেখক' },
  { id: 'important-days', labelEn: 'Important Days & Dates', labelBn: 'গুরুত্বপূর্ণ দিবস ও তারিখ' },
  {
    id: 'art-culture-festivals',
    labelEn: 'Art, Culture, Classical Dances & Festivals',
    labelBn: 'শিল্প, সংস্কৃতি, শাস্ত্রীয় নৃত্য ও উৎসব',
  },
  {
    id: 'defence-space-computer',
    labelEn: 'Defence, Space (ISRO) & Computer Basics',
    labelBn: 'প্রতিরক্ষা, মহাকাশ (ISRO) ও কম্পিউটার',
  },
];

export const CORE_GK_TOPIC_IDS: readonly CoreGkTopicId[] = GK_TOPICS.filter(
  (t): t is GkTopicDef & { id: CoreGkTopicId } => t.id !== 'all'
).map((t) => t.id);

export function getGkTopicDef(id: GkTopicId): GkTopicDef {
  return GK_TOPICS.find((t) => t.id === id) ?? GK_TOPICS[0];
}

/**
 * Compact bilingual GK entry tuple:
 * [qEn, qBn, optionsEn(4), optionsBn(4), correctIndex, expEn, expBn, difficulty]
 */
export type GkEntryTuple = readonly [
  qEn: string,
  qBn: string,
  optionsEn: readonly [string, string, string, string],
  optionsBn: readonly [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  expEn: string,
  expBn: string,
  difficulty: ExamDifficulty,
];

const ALL_EXAMS: Exclude<ExamTargetId, 'all'>[] = ['ssc-gd', 'agniveer-gd', 'kp', 'wbp'];

export function buildGkQuestionsForTopic(
  topicId: CoreGkTopicId,
  entries: readonly GkEntryTuple[],
  exams: Exclude<ExamTargetId, 'all'>[] = ALL_EXAMS
): ExamQuestion[] {
  return entries.map((e, idx) => ({
    id: `gk-t-${topicId}-${idx + 1}`,
    subject: 'gk',
    templateId: `gk:${topicId}`,
    difficulty: e[7],
    exams,
    questionEn: e[0],
    questionBn: e[1],
    optionsEn: [e[2][0], e[2][1], e[2][2], e[2][3]],
    optionsBn: [e[3][0], e[3][1], e[3][2], e[3][3]],
    correctIndex: e[4],
    explanationEn: e[5],
    explanationBn: e[6],
  }));
}
