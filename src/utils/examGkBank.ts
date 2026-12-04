import type { ExamDifficulty, ExamQuestion } from './examBank';
import {
  CURRENT_AFFAIRS_2026_DATA,
  LiveCurrentAffairsCache,
  fetchAndCacheLiveCurrentAffairs,
  getCachedLiveCurrentAffairs,
} from './examCurrentAffairs2026';
import { GK_PART1_DATA } from './examGkDataPart1';
import { GK_PART2_DATA } from './examGkDataPart2';
import {
  CORE_GK_TOPIC_IDS,
  CoreGkTopicId,
  GK_TOPICS,
  GkTopicDef,
  GkTopicId,
  buildGkQuestionsForTopic,
  getGkTopicDef,
} from './examGkTypes';
import { SeededRandom } from './rng';

export {
  CORE_GK_TOPIC_IDS,
  GK_TOPICS,
  fetchAndCacheLiveCurrentAffairs,
  getCachedLiveCurrentAffairs,
  getGkTopicDef,
};
export type { CoreGkTopicId, GkTopicDef, GkTopicId, LiveCurrentAffairsCache };

const RECENT_EXAM_GK_IDS_KEY = 'lumen_recent_exam_gk_ids_v1';
const MAX_RECENT_GK_IDS = 45;
let inMemoryRecentGkIds: string[] = [];

function getRecentExamGkIds(): string[] {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const raw = window.sessionStorage.getItem(RECENT_EXAM_GK_IDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((id): id is string => typeof id === 'string');
        }
      }
    }
  } catch {
    // Fallback to in-memory history in restricted storage environments
  }
  return [...inMemoryRecentGkIds];
}

export function recordRecentExamGkIds(ids: string[]): void {
  if (ids.length === 0) return;
  const merged = [...getRecentExamGkIds(), ...ids].slice(-MAX_RECENT_GK_IDS);
  inMemoryRecentGkIds = merged;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(RECENT_EXAM_GK_IDS_KEY, JSON.stringify(merged));
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export const TOPIC_GK_BANKS: Record<CoreGkTopicId, ExamQuestion[]> = {
  'current-affairs-2026': buildGkQuestionsForTopic(
    'current-affairs-2026',
    CURRENT_AFFAIRS_2026_DATA
  ),
  'rivers-dams': buildGkQuestionsForTopic('rivers-dams', GK_PART1_DATA['rivers-dams']),
  'states-capitals': buildGkQuestionsForTopic('states-capitals', GK_PART1_DATA['states-capitals']),
  'countries-currencies': buildGkQuestionsForTopic(
    'countries-currencies',
    GK_PART1_DATA['countries-currencies']
  ),
  'ancient-medieval-history': buildGkQuestionsForTopic(
    'ancient-medieval-history',
    GK_PART1_DATA['ancient-medieval-history']
  ),
  'freedom-movement': buildGkQuestionsForTopic(
    'freedom-movement',
    GK_PART1_DATA['freedom-movement']
  ),
  'geography-parks': buildGkQuestionsForTopic('geography-parks', GK_PART1_DATA['geography-parks']),
  'west-bengal-gk': buildGkQuestionsForTopic('west-bengal-gk', GK_PART1_DATA['west-bengal-gk']),
  'constitution-polity': buildGkQuestionsForTopic(
    'constitution-polity',
    GK_PART1_DATA['constitution-polity']
  ),
  'economy-plans': buildGkQuestionsForTopic('economy-plans', GK_PART2_DATA['economy-plans']),
  'awards-honours': buildGkQuestionsForTopic('awards-honours', GK_PART2_DATA['awards-honours']),
  'sports-trophies': buildGkQuestionsForTopic('sports-trophies', GK_PART2_DATA['sports-trophies']),
  'books-authors': buildGkQuestionsForTopic('books-authors', GK_PART2_DATA['books-authors']),
  'important-days': buildGkQuestionsForTopic('important-days', GK_PART2_DATA['important-days']),
  'art-culture-festivals': buildGkQuestionsForTopic(
    'art-culture-festivals',
    GK_PART2_DATA['art-culture-festivals']
  ),
  'defence-space-computer': buildGkQuestionsForTopic(
    'defence-space-computer',
    GK_PART2_DATA['defence-space-computer']
  ),
};

export const ALL_TOPIC_GK_QUESTIONS: ExamQuestion[] = CORE_GK_TOPIC_IDS.flatMap(
  (topicId) => TOPIC_GK_BANKS[topicId]
);

export function getTopicGkQuestions(topicId: GkTopicId): ExamQuestion[] {
  if (topicId === 'all') return ALL_TOPIC_GK_QUESTIONS;
  if (topicId === 'current-affairs-2026') {
    const live = getCachedLiveCurrentAffairs().questions;
    return [...TOPIC_GK_BANKS['current-affairs-2026'], ...live];
  }
  return TOPIC_GK_BANKS[topicId] ?? ALL_TOPIC_GK_QUESTIONS;
}

function difficultyDistance(qDiff: ExamDifficulty, targetDiff: ExamDifficulty): number {
  const rank: Record<ExamDifficulty, number> = { basic: 0, moderate: 1, hard: 2 };
  return Math.abs(rank[qDiff] - rank[targetDiff]);
}

function sortGkPool(
  pool: ExamQuestion[],
  rng: SeededRandom,
  targetDifficulty: ExamDifficulty,
  excludedSignatures: Set<string>,
  recentSet: Set<string>,
  trackRecentHistory: boolean
): ExamQuestion[] {
  const shuffled = rng.shuffle(pool);
  return [...shuffled].sort((a, b) => {
    const aExcluded = excludedSignatures.has(a.id) ? 2 : trackRecentHistory && recentSet.has(a.id) ? 1 : 0;
    const bExcluded = excludedSignatures.has(b.id) ? 2 : trackRecentHistory && recentSet.has(b.id) ? 1 : 0;
    if (aExcluded !== bExcluded) return aExcluded - bExcluded;

    const aDiff = difficultyDistance(a.difficulty, targetDifficulty);
    const bDiff = difficultyDistance(b.difficulty, targetDifficulty);
    return aDiff - bDiff;
  });
}

/**
 * Selects non-repeating bilingual GK questions:
 * - When `topicId !== 'all'`: strictly returns `count` unique questions from that single GK topic
 *   (every topic has 22 unique questions, guaranteeing 10 Sprint / 20 Mock Test with zero repeats).
 * - When `topicId === 'all'`: spreads questions evenly round-robin across all 15 GK topics.
 * - When `trackRecentHistory === false`: strictly deterministic for seeded 1v1 Exam Battles.
 */
export function generateDynamicExamGkQuestions(
  rng: SeededRandom,
  count: number,
  difficulty: ExamDifficulty,
  excludedSignatures: Set<string>,
  trackRecentHistory = true,
  topicId: GkTopicId = 'all'
): ExamQuestion[] {
  const recentSet = trackRecentHistory ? new Set(getRecentExamGkIds()) : new Set<string>();

  if (topicId === 'current-affairs-2026') {
    const builtInPool = sortGkPool(
      TOPIC_GK_BANKS['current-affairs-2026'],
      rng,
      difficulty,
      excludedSignatures,
      recentSet,
      trackRecentHistory
    );
    const liveCached = trackRecentHistory ? getCachedLiveCurrentAffairs().questions : [];
    if (liveCached.length === 0) {
      return builtInPool.slice(0, count);
    }
    const sortedLive = sortGkPool(
      liveCached,
      rng,
      difficulty,
      excludedSignatures,
      recentSet,
      trackRecentHistory
    );
    const liveQuota = Math.min(sortedLive.length, count >= 15 ? 4 : 2);
    const builtInQuota = Math.max(0, count - liveQuota);
    return rng.shuffle([
      ...builtInPool.slice(0, builtInQuota),
      ...sortedLive.slice(0, liveQuota),
    ]).slice(0, count);
  }

  if (topicId !== 'all') {
    const topicPool = TOPIC_GK_BANKS[topicId] ?? [];
    const prioritized = sortGkPool(
      topicPool,
      rng,
      difficulty,
      excludedSignatures,
      recentSet,
      trackRecentHistory
    );
    return prioritized.slice(0, count);
  }

  // All GK Topics (Mixed): round-robin across all 15 topics in shuffled order
  const topicOrder = rng.shuffle([...CORE_GK_TOPIC_IDS]);
  const queues = topicOrder.map((tId) =>
    sortGkPool(
      TOPIC_GK_BANKS[tId],
      rng,
      difficulty,
      excludedSignatures,
      recentSet,
      trackRecentHistory
    )
  );

  const selected: ExamQuestion[] = [];
  const usedIds = new Set<string>();
  let round = 0;

  while (selected.length < count) {
    let addedInRound = false;
    for (let i = 0; i < queues.length && selected.length < count; i++) {
      const candidate = queues[i][round];
      if (candidate && !usedIds.has(candidate.id)) {
        usedIds.add(candidate.id);
        selected.push(candidate);
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round += 1;
  }

  return selected;
}
