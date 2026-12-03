import {
  AvatarFrameId,
  BattleRecordStats,
  CosmeticThemeId,
  DailyDomainEntry,
  DailyRecord,
  ExamStats,
  GAME_LIST,
  GameId,
  GameStats,
  Language,
  PlayerProfileState,
  RoundComparison,
  RoundMetrics,
  SocialAuthProvider,
  StorageState,
} from '../types/game';
import {
  AVATAR_FRAMES,
  COSMETIC_THEMES,
  GAMING_AVATARS,
  PLAYER_TITLES,
  createDefaultProfile,
  createEmptyBattleRecord,
  generateGuestTag,
} from './profile';
import {
  ANTI_CHEAT_BOUNDS,
  clampDecimal,
  clampInt,
  clampReactionMs,
  computeIntegritySeal,
  sanitizeDisplayText,
  sanitizeHttpsUrl,
  stableSerialize,
  verifyIntegritySeal,
} from './security';

/**
 * Stable localStorage key — NEVER rename or call localStorage.clear() across updates
 * so existing players always keep their progress, scores, levels, and settings.
 */
export const STORAGE_KEY = 'lumen_cognitive_state_v1';
const STORAGE_SHADOW_KEY = 'lumen_cognitive_state_v1_guard';
export const CURRENT_SCHEMA_VERSION = 1;
const LEGACY_STORAGE_VERSION = 4;
const SAVE_CODE_PREFIX = 'LUMEN1:';
const MAX_SAVE_CODE_LENGTH = 120_000;
const MAX_DAILY_HISTORY_DAYS = 90;
const MAX_RECENT_ROUNDS = 60;

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const KNOWN_GAME_IDS = new Set<string>(GAME_LIST.map((g) => g.id));
const KNOWN_TOP_LEVEL_KEYS = new Set([
  'schemaVersion',
  'version',
  'muted',
  'vibrationEnabled',
  'language',
  'playerName',
  'autoAdvance',
  'profile',
  'battleRecord',
  'examStats',
  'stats',
  'bestScores',
  'maxLevels',
  'dailyHistory',
  'history',
  'dailyTasks',
  'recentRounds',
  'extraStats',
  'extraFields',
  '_integrity',
]);

const GAME_BENCHMARKS: Record<GameId, { targetScore: number; idealReactionMs: number }> = {
  'pattern-matrix': { targetScore: 2200, idealReactionMs: 550 },
  'stroop-reflex': { targetScore: 3400, idealReactionMs: 580 },
  'quick-math': { targetScore: 3200, idealReactionMs: 1150 },
  'sequence-trail': { targetScore: 2800, idealReactionMs: 520 },
  'dual-n-back': { targetScore: 2100, idealReactionMs: 760 },
  'logic-deductor': { targetScore: 2600, idealReactionMs: 1650 },
  'odd-one-out': { targetScore: 2900, idealReactionMs: 820 },
  'chimp-grid': { targetScore: 2400, idealReactionMs: 620 },
  'laser-bounce': { targetScore: 2500, idealReactionMs: 780 },
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toNonNegativeInt(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.round(value));
}

function toPositiveInt(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(1, Math.round(value));
}

function toOptionalPositiveInt(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null;
  return Math.round(value);
}

function toOptionalNonNegativeInt(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
  return Math.round(value);
}

function isValidDateKey(key: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  // Block future-dated streak/history injection via localStorage editing
  const today = getLocalDateKey();
  return key <= today && key >= '2024-01-01';
}

/**
 * Safe recursive deep merge that overlays saved values onto default templates while
 * stripping prototype-pollution keys and preserving any newly introduced default fields.
 */
export function deepMergeWithDefaults<T>(defaults: T, saved: unknown): T {
  if (!isPlainObject(defaults) || !isPlainObject(saved)) {
    return (saved !== undefined ? saved : defaults) as T;
  }

  const result: Record<string, unknown> = { ...defaults };

  for (const key of Object.keys(saved)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    const savedVal = saved[key];
    if (savedVal === undefined) continue;

    const defaultVal = (defaults as Record<string, unknown>)[key];
    if (isPlainObject(defaultVal) && isPlainObject(savedVal)) {
      result[key] = deepMergeWithDefaults(defaultVal, savedVal);
    } else {
      result[key] = savedVal;
    }
  }

  return result as T;
}

export function createEmptyStats(): GameStats {
  return {
    highScore: 0,
    bestReactionMs: null,
    bestAccuracy: 0,
    bestStreak: 0,
    maxLevel: 1,
    gamesPlayed: 0,
    lastScore: null,
  };
}

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createDefaultPlayerData(): StorageState {
  const defaultProfile = createDefaultProfile();
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    version: LEGACY_STORAGE_VERSION,
    muted: false,
    vibrationEnabled: true,
    language: 'en',
    playerName: defaultProfile.guestId,
    autoAdvance: false,
    profile: defaultProfile,
    battleRecord: createEmptyBattleRecord(),
    examStats: createEmptyExamStats(),
    stats: {
      'pattern-matrix': createEmptyStats(),
      'stroop-reflex': createEmptyStats(),
      'quick-math': createEmptyStats(),
      'sequence-trail': createEmptyStats(),
      'dual-n-back': createEmptyStats(),
      'logic-deductor': createEmptyStats(),
      'odd-one-out': createEmptyStats(),
      'chimp-grid': createEmptyStats(),
      'laser-bounce': createEmptyStats(),
    },
    dailyHistory: {},
    dailyTasks: {},
    recentRounds: [],
  };
}

const VALID_AVATAR_IDS = new Set(GAMING_AVATARS.map((a) => a.id));
const VALID_TITLE_IDS = new Set(PLAYER_TITLES.map((t) => t.id));
const VALID_THEME_IDS = new Set<string>(COSMETIC_THEMES.map((t) => t.id));
const VALID_FRAME_IDS = new Set<string>(AVATAR_FRAMES.map((f) => f.id));

function sanitizePlayerProfile(raw: unknown): PlayerProfileState {
  const fallback = createDefaultProfile();
  if (!isPlainObject(raw)) return fallback;

  const provider: SocialAuthProvider =
    raw.provider === 'google' || raw.provider === 'facebook' ? raw.provider : 'guest';
  const guestId =
    typeof raw.guestId === 'string' && raw.guestId.trim().length >= 3
      ? sanitizeDisplayText(raw.guestId, generateGuestTag(), 24)
      : generateGuestTag();
  const avatarId =
    typeof raw.avatarId === 'string' && VALID_AVATAR_IDS.has(raw.avatarId)
      ? raw.avatarId
      : fallback.avatarId;
  const selectedTitleId =
    typeof raw.selectedTitleId === 'string' && VALID_TITLE_IDS.has(raw.selectedTitleId)
      ? raw.selectedTitleId
      : 'auto';
  const equippedThemeId: CosmeticThemeId =
    typeof raw.equippedThemeId === 'string' && VALID_THEME_IDS.has(raw.equippedThemeId)
      ? (raw.equippedThemeId as CosmeticThemeId)
      : 'classic-cyan';
  const equippedFrameId: AvatarFrameId =
    typeof raw.equippedFrameId === 'string' && VALID_FRAME_IDS.has(raw.equippedFrameId)
      ? (raw.equippedFrameId as AvatarFrameId)
      : 'default';
  // Enforce strict HTTPS-only avatar URLs (blocks http:// mixed content and javascript:/data: URIs)
  const photoUrl = sanitizeHttpsUrl(raw.photoUrl, 500);

  return {
    guestId,
    avatarId,
    photoUrl,
    selectedTitleId,
    equippedThemeId,
    equippedFrameId,
    hardcoreSuddenDeath: Boolean(raw.hardcoreSuddenDeath),
    lastCelebratedLevel: clampInt(raw.lastCelebratedLevel, 1, 100, 1),
    provider,
    socialEmail:
      typeof raw.socialEmail === 'string' && raw.socialEmail.trim().length > 0
        ? sanitizeDisplayText(raw.socialEmail, '', 80) || undefined
        : undefined,
    linkedAt: typeof raw.linkedAt === 'string' ? raw.linkedAt.slice(0, 40) : undefined,
    xp: clampInt(raw.xp, 0, ANTI_CHEAT_BOUNDS.MAX_PLAYER_XP, 0),
  };
}

function sanitizeBattleRecord(raw: unknown): BattleRecordStats {
  const base = createEmptyBattleRecord();
  if (!isPlainObject(raw)) return base;
  const wins = clampInt(raw.wins, 0, 50_000, 0);
  const losses = clampInt(raw.losses, 0, 50_000, 0);
  const draws = clampInt(raw.draws, 0, 50_000, 0);
  const bestWinStreak = clampInt(raw.bestWinStreak, 0, wins, 0);
  const currentWinStreak = clampInt(raw.currentWinStreak, 0, bestWinStreak, 0);
  return {
    wins,
    losses,
    draws,
    currentWinStreak,
    bestWinStreak,
  };
}

export function createEmptyExamStats(): ExamStats {
  return {
    testsCompleted: 0,
    totalQuestionsAnswered: 0,
    totalCorrect: 0,
    bestScore: 0,
    bestAccuracy: 0,
    bestMockScore: 0,
  };
}

function sanitizeExamStats(raw: unknown): ExamStats {
  const base = createEmptyExamStats();
  if (!isPlainObject(raw)) return base;
  const testsCompleted = clampInt(raw.testsCompleted, 0, 50_000, 0);
  const totalQuestionsAnswered = clampInt(raw.totalQuestionsAnswered, 0, 1_000_000, 0);
  const totalCorrect = clampInt(raw.totalCorrect, 0, totalQuestionsAnswered, 0);
  return {
    testsCompleted,
    totalQuestionsAnswered,
    totalCorrect,
    bestScore: clampDecimal(raw.bestScore, 0, ANTI_CHEAT_BOUNDS.MAX_EXAM_SOLO_SCORE, 0),
    bestAccuracy: clampInt(raw.bestAccuracy, 0, 100, 0),
    bestMockScore: clampDecimal(raw.bestMockScore, 0, ANTI_CHEAT_BOUNDS.MAX_EXAM_SOLO_SCORE, 0),
    lastExamId:
      typeof raw.lastExamId === 'string' && raw.lastExamId.trim().length > 0
        ? sanitizeDisplayText(raw.lastExamId, '', 32) || undefined
        : undefined,
  };
}

function sanitizeGameStats(raw: unknown): GameStats {
  const base = createEmptyStats();
  if (!isPlainObject(raw)) return base;

  const merged = deepMergeWithDefaults(base, raw);
  const lastScoreRaw = toOptionalNonNegativeInt(merged.lastScore);
  return {
    highScore: clampInt(merged.highScore, 0, ANTI_CHEAT_BOUNDS.MAX_SOLO_ROUND_SCORE, 0),
    bestReactionMs: clampReactionMs(merged.bestReactionMs),
    bestAccuracy: clampInt(merged.bestAccuracy, 0, 100, 0),
    bestStreak: clampInt(merged.bestStreak, 0, ANTI_CHEAT_BOUNDS.MAX_SOLO_STREAK, 0),
    maxLevel: clampInt(merged.maxLevel, 1, ANTI_CHEAT_BOUNDS.MAX_SOLO_LEVEL, 1),
    gamesPlayed: clampInt(merged.gamesPlayed, 0, 100_000, 0),
    lastScore:
      lastScoreRaw !== null
        ? Math.min(ANTI_CHEAT_BOUNDS.MAX_SOLO_ROUND_SCORE, lastScoreRaw)
        : null,
  };
}

function sanitizeDailyDomainEntry(raw: unknown): DailyDomainEntry | null {
  if (!isPlainObject(raw)) return null;
  return {
    bestScore: clampInt(raw.bestScore, 0, ANTI_CHEAT_BOUNDS.MAX_SOLO_ROUND_SCORE, 0),
    bestAccuracy: clampInt(raw.bestAccuracy, 0, 100, 0),
    bestReactionMs: clampReactionMs(raw.bestReactionMs),
    roundsPlayed: clampInt(raw.roundsPlayed, 0, 500, 0),
    domainPoints: clampInt(raw.domainPoints, 0, ANTI_CHEAT_BOUNDS.MAX_DAILY_DOMAIN_POINTS, 0),
  };
}

function sanitizeDailyHistory(raw: unknown): Record<string, DailyRecord> {
  if (!isPlainObject(raw)) return {};
  const cleaned: Record<string, DailyRecord> = {};

  const dateKeys = Object.keys(raw)
    .filter((k) => !FORBIDDEN_KEYS.has(k) && isValidDateKey(k))
    .sort()
    .slice(-MAX_DAILY_HISTORY_DAYS);

  for (const dateKey of dateKeys) {
    const entry = raw[dateKey];
    if (!isPlainObject(entry)) continue;

    const domains: Partial<Record<GameId, DailyDomainEntry>> = {};
    if (isPlainObject(entry.domains)) {
      for (const game of GAME_LIST) {
        const domainEntry = sanitizeDailyDomainEntry(entry.domains[game.id]);
        if (domainEntry) {
          domains[game.id] = domainEntry;
        }
      }
    }

    // Always derive brainScore from verified domain entries rather than trusting raw localStorage values
    const brainScore = computeDailyBrainScore(domains);

    cleaned[dateKey] = {
      date: dateKey,
      domains,
      brainScore,
    };
  }

  return cleaned;
}

function sanitizeDailyTasks(raw: unknown): Record<string, string[]> {
  if (!isPlainObject(raw)) return {};
  const cleaned: Record<string, string[]> = {};

  const dateKeys = Object.keys(raw)
    .filter((k) => !FORBIDDEN_KEYS.has(k) && isValidDateKey(k))
    .sort()
    .slice(-MAX_DAILY_HISTORY_DAYS);

  for (const dateKey of dateKeys) {
    const val = raw[dateKey];
    if (Array.isArray(val)) {
      cleaned[dateKey] = val
        .filter((item): item is string => typeof item === 'string' && KNOWN_GAME_IDS.has(item))
        .slice(0, 32);
    }
  }

  return cleaned;
}

function sanitizeRoundMetrics(raw: unknown): RoundMetrics | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.gameId !== 'string' || !KNOWN_GAME_IDS.has(raw.gameId)) return null;

  const correctCount = clampInt(raw.correctCount, 0, ANTI_CHEAT_BOUNDS.MAX_SOLO_CORRECT, 0);
  const wrongCount = clampInt(raw.wrongCount, 0, ANTI_CHEAT_BOUNDS.MAX_SOLO_WRONG, 0);
  const clampedReaction = clampReactionMs(raw.avgReactionMs) ?? 0;

  return {
    gameId: raw.gameId as GameId,
    seed: typeof raw.seed === 'string' ? sanitizeDisplayText(raw.seed, 'LEGACY', 32) : 'LEGACY',
    score: clampInt(raw.score, 0, ANTI_CHEAT_BOUNDS.MAX_SOLO_ROUND_SCORE, 0),
    correctCount,
    wrongCount,
    accuracy: clampInt(raw.accuracy, 0, 100, 0),
    avgReactionMs: correctCount > 0 ? clampedReaction : 0,
    maxStreak: clampInt(raw.maxStreak, 0, Math.max(correctCount, 1), 0),
    startLevel: clampInt(raw.startLevel, 1, ANTI_CHEAT_BOUNDS.MAX_SOLO_LEVEL, 1),
    endLevel: clampInt(raw.endLevel, 1, ANTI_CHEAT_BOUNDS.MAX_SOLO_LEVEL, 1),
    maxLevel: clampInt(raw.maxLevel, 1, ANTI_CHEAT_BOUNDS.MAX_SOLO_LEVEL, 1),
    completedAt:
      typeof raw.completedAt === 'string' && raw.completedAt.length > 0
        ? raw.completedAt.slice(0, 40)
        : new Date().toISOString(),
  };
}

/**
 * Migrates and deep-merges any saved or imported player data object into the latest
 * StorageState schema without discarding existing progress or unknown future fields.
 */
export function migratePlayerData(raw: unknown): StorageState {
  const defaults = createDefaultPlayerData();
  if (!isPlainObject(raw)) return defaults;

  const mergedStats: Record<GameId, GameStats> = { ...defaults.stats };
  const extraStats: Record<string, GameStats> = {};

  // 1. Merge known games and preserve any unknown/future game IDs in stats
  if (isPlainObject(raw.stats)) {
    for (const key of Object.keys(raw.stats)) {
      if (FORBIDDEN_KEYS.has(key)) continue;
      if (KNOWN_GAME_IDS.has(key)) {
        mergedStats[key as GameId] = sanitizeGameStats(raw.stats[key]);
      } else {
        extraStats[key] = sanitizeGameStats(raw.stats[key]);
      }
    }
  }

  // Also preserve previously captured extraStats
  if (isPlainObject(raw.extraStats)) {
    for (const key of Object.keys(raw.extraStats)) {
      if (FORBIDDEN_KEYS.has(key)) continue;
      if (KNOWN_GAME_IDS.has(key)) {
        // If a previously future game is now registered in GAME_LIST, promote its stats!
        const promoted = sanitizeGameStats(raw.extraStats[key]);
        const current = mergedStats[key as GameId];
        mergedStats[key as GameId] = {
          highScore: Math.max(current.highScore, promoted.highScore),
          bestReactionMs:
            current.bestReactionMs && promoted.bestReactionMs
              ? Math.min(current.bestReactionMs, promoted.bestReactionMs)
              : current.bestReactionMs ?? promoted.bestReactionMs,
          bestAccuracy: Math.max(current.bestAccuracy, promoted.bestAccuracy),
          bestStreak: Math.max(current.bestStreak, promoted.bestStreak),
          maxLevel: Math.max(current.maxLevel, promoted.maxLevel),
          gamesPlayed: Math.max(current.gamesPlayed, promoted.gamesPlayed),
          lastScore: current.lastScore ?? promoted.lastScore,
        };
      } else if (!extraStats[key]) {
        extraStats[key] = sanitizeGameStats(raw.extraStats[key]);
      }
    }
  }

  // 2. Support legacy/flat bestScores or maxLevels maps if encountered in older/custom exports
  if (isPlainObject(raw.bestScores)) {
    for (const game of GAME_LIST) {
      const legacyBest = toNonNegativeInt(raw.bestScores[game.id], 0);
      if (legacyBest > mergedStats[game.id].highScore) {
        mergedStats[game.id].highScore = legacyBest;
      }
    }
  }
  if (isPlainObject(raw.maxLevels)) {
    for (const game of GAME_LIST) {
      const legacyLevel = toPositiveInt(raw.maxLevels[game.id], 1);
      if (legacyLevel > mergedStats[game.id].maxLevel) {
        mergedStats[game.id].maxLevel = legacyLevel;
      }
    }
  }

  // 3. Merge dailyHistory (also accepting alias `history` if present)
  const rawDailyHistory = isPlainObject(raw.dailyHistory)
    ? raw.dailyHistory
    : isPlainObject(raw.history)
      ? raw.history
      : {};
  const dailyHistory = sanitizeDailyHistory(rawDailyHistory);

  // 4. Merge dailyTasks
  const dailyTasks = sanitizeDailyTasks(raw.dailyTasks);

  // 5. Merge recentRounds
  const recentRounds: RoundMetrics[] = Array.isArray(raw.recentRounds)
    ? raw.recentRounds
        .map((r) => sanitizeRoundMetrics(r))
        .filter((r): r is RoundMetrics => r !== null)
        .slice(-MAX_RECENT_ROUNDS)
    : [];

  // 6. Preserve any unknown top-level fields added by future app versions
  const extraFields: Record<string, unknown> = {};
  if (isPlainObject(raw.extraFields)) {
    for (const key of Object.keys(raw.extraFields)) {
      if (!FORBIDDEN_KEYS.has(key) && !KNOWN_TOP_LEVEL_KEYS.has(key)) {
        extraFields[key] = raw.extraFields[key];
      }
    }
  }
  for (const key of Object.keys(raw)) {
    if (!FORBIDDEN_KEYS.has(key) && !KNOWN_TOP_LEVEL_KEYS.has(key)) {
      extraFields[key] = raw[key];
    }
  }

  const language: Language = raw.language === 'bn' ? 'bn' : 'en';
  const savedSchemaVersion =
    typeof raw.schemaVersion === 'number' && Number.isFinite(raw.schemaVersion)
      ? Math.max(CURRENT_SCHEMA_VERSION, Math.round(raw.schemaVersion))
      : CURRENT_SCHEMA_VERSION;

  const profile = sanitizePlayerProfile(raw.profile);
  const battleRecord = sanitizeBattleRecord(raw.battleRecord);
  const examStats = sanitizeExamStats(raw.examStats);
  const rawName = typeof raw.playerName === 'string' ? raw.playerName.trim().slice(0, 24) : '';
  const resolvedPlayerName = rawName || profile.guestId;

  const migrated: StorageState = {
    schemaVersion: savedSchemaVersion,
    version: LEGACY_STORAGE_VERSION,
    muted: Boolean(raw.muted),
    vibrationEnabled:
      typeof raw.vibrationEnabled === 'boolean' ? raw.vibrationEnabled : true,
    language,
    playerName: resolvedPlayerName,
    autoAdvance: Boolean(raw.autoAdvance),
    profile,
    battleRecord,
    examStats,
    stats: mergedStats,
    dailyHistory,
    dailyTasks,
    recentRounds,
  };

  if (Object.keys(extraStats).length > 0) {
    migrated.extraStats = extraStats;
  }
  if (Object.keys(extraFields).length > 0) {
    migrated.extraFields = extraFields;
  }

  return migrated;
}

/**
 * Builds a deterministic canonical string over all tamper-sensitive gameplay stats,
 * scores, reaction times, streaks, XP, battle records, and exam scores.
 */
function buildStorageIntegrityCanonical(state: StorageState): string {
  return stableSerialize({
    xp: state.profile.xp,
    stats: state.stats,
    dailyHistory: state.dailyHistory,
    battleRecord: state.battleRecord,
    examStats: state.examStats ?? createEmptyExamStats(),
    recentRounds: state.recentRounds.slice(-MAX_RECENT_ROUNDS),
  });
}

function parseSignedStorageEntry(rawJson: string): {
  state: StorageState;
  hasSeal: boolean;
  sealValid: boolean;
} | null {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!isPlainObject(parsed)) return null;
    const migrated = migratePlayerData(parsed);
    const rawSeal = parsed._integrity;
    if (typeof rawSeal === 'string' && rawSeal.length > 0) {
      const canonical = buildStorageIntegrityCanonical(migrated);
      return {
        state: migrated,
        hasSeal: true,
        sealValid: verifyIntegritySeal(canonical, rawSeal, 'storage'),
      };
    }
    return {
      state: migrated,
      hasSeal: false,
      sealValid: true,
    };
  } catch {
    return null;
  }
}

/**
 * Primary backward-compatible loader with localStorage anti-tamper verification.
 * - Legitimate legacy unsigned saves are seamlessly upgraded and signed on next write.
 * - If a signed payload is manually edited in DevTools (checksum mismatch), it restores
 *   the last verified shadow snapshot so forged scores/streaks/reaction times cannot stick.
 */
export function loadPlayerData(): StorageState {
  if (typeof window === 'undefined') return createDefaultPlayerData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createDefaultPlayerData();
      saveStorageState(fresh);
      return fresh;
    }

    const primary = parseSignedStorageEntry(raw);
    if (!primary) {
      const shadowRaw = window.localStorage.getItem(STORAGE_SHADOW_KEY);
      const shadow = shadowRaw ? parseSignedStorageEntry(shadowRaw) : null;
      if (shadow && shadow.hasSeal && shadow.sealValid) {
        return shadow.state;
      }
      return createDefaultPlayerData();
    }

    // Tamper detected on primary storage: restore verified shadow backup if intact
    if (primary.hasSeal && !primary.sealValid) {
      const shadowRaw = window.localStorage.getItem(STORAGE_SHADOW_KEY);
      const shadow = shadowRaw ? parseSignedStorageEntry(shadowRaw) : null;
      if (shadow && shadow.hasSeal && shadow.sealValid) {
        saveStorageState(shadow.state);
        return shadow.state;
      }
      // Re-seal sanitized/clamped data if no valid shadow exists
      saveStorageState(primary.state);
      return primary.state;
    }

    // Upgrade legacy unsigned saves to signed + shadowed state transparently
    if (!primary.hasSeal) {
      saveStorageState(primary.state);
    }

    return primary.state;
  } catch {
    // Return safe in-memory defaults without deleting or overwriting the raw storage key
    return createDefaultPlayerData();
  }
}

/** Alias retained for backward compatibility with existing imports */
export function loadStorageState(): StorageState {
  return loadPlayerData();
}

export function saveStorageState(state: StorageState): void {
  if (typeof window === 'undefined') return;
  try {
    const normalized = migratePlayerData(state);
    const keys = Object.keys(normalized.dailyHistory).sort();
    const trimmedHistory: Record<string, DailyRecord> = {};
    for (const k of keys.slice(-MAX_DAILY_HISTORY_DAYS)) {
      trimmedHistory[k] = normalized.dailyHistory[k];
    }

    const taskKeys = Object.keys(normalized.dailyTasks ?? {}).sort();
    const trimmedTasks: Record<string, string[]> = {};
    for (const k of taskKeys.slice(-MAX_DAILY_HISTORY_DAYS)) {
      trimmedTasks[k] = normalized.dailyTasks[k];
    }

    const trimmedState: StorageState = {
      ...normalized,
      dailyHistory: trimmedHistory,
      dailyTasks: trimmedTasks,
      recentRounds: normalized.recentRounds.slice(-MAX_RECENT_ROUNDS),
    };

    const integritySeal = computeIntegritySeal(
      buildStorageIntegrityCanonical(trimmedState),
      'storage'
    );

    // Re-attach preserved extraStats and unknown top-level fields so future schemas remain intact
    const mergedStatsForDisk: Record<string, GameStats> = {
      ...(trimmedState.extraStats ?? {}),
      ...trimmedState.stats,
    };

    const payload: Record<string, unknown> = {
      ...(trimmedState.extraFields ?? {}),
      schemaVersion: Math.max(
        CURRENT_SCHEMA_VERSION,
        trimmedState.schemaVersion ?? CURRENT_SCHEMA_VERSION
      ),
      version: LEGACY_STORAGE_VERSION,
      muted: trimmedState.muted,
      vibrationEnabled: trimmedState.vibrationEnabled ?? true,
      language: trimmedState.language,
      playerName: trimmedState.playerName,
      autoAdvance: trimmedState.autoAdvance,
      profile: trimmedState.profile,
      battleRecord: trimmedState.battleRecord,
      examStats: trimmedState.examStats ?? createEmptyExamStats(),
      stats: mergedStatsForDisk,
      dailyHistory: trimmedHistory,
      dailyTasks: trimmedTasks,
      recentRounds: trimmedState.recentRounds,
      _integrity: integritySeal,
    };

    const serialized = JSON.stringify(payload);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    window.localStorage.setItem(STORAGE_SHADOW_KEY, serialized);
  } catch {
    // Ignore storage quota or private-browsing exceptions
  }
}

/* ============================================================================
 * BACKUP & RESTORE SAVE CODE (UTF-8 SAFE ENCODED JSON)
 * ============================================================================ */

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUtf8(base64: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export interface SaveBackupSummary {
  playerName: string;
  totalRounds: number;
  activeDays: number;
  highestLevel: number;
  language: Language;
  exportedAt: string | null;
}

export type ImportSaveResult =
  | {
      ok: true;
      state: StorageState;
      summary: SaveBackupSummary;
    }
  | {
      ok: false;
      errorCode: 'empty' | 'too_large' | 'invalid_format' | 'corrupted';
    };

function summarizeState(state: StorageState, exportedAt: string | null): SaveBackupSummary {
  let totalRounds = 0;
  let highestLevel = 1;
  for (const game of GAME_LIST) {
    const s = state.stats[game.id];
    totalRounds += s.gamesPlayed;
    if (s.gamesPlayed > 0 && s.maxLevel > highestLevel) {
      highestLevel = s.maxLevel;
    }
  }
  const activeDays = Object.values(state.dailyHistory).filter((d) => d.brainScore > 0).length;
  return {
    playerName: state.playerName,
    totalRounds,
    activeDays,
    highestLevel,
    language: state.language,
    exportedAt,
  };
}

/**
 * Encodes the player's complete progress, scores, levels, history, and settings
 * into a portable, versioned Save Code string (UTF-8 safe for Bengali names).
 */
export function exportSaveCode(state: StorageState): string {
  const normalized = migratePlayerData(state);
  const integrity = computeIntegritySeal(buildStorageIntegrityCanonical(normalized), 'savecode');
  const envelope = {
    app: 'lumen',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    integrity,
    data: normalized,
  };
  return `${SAVE_CODE_PREFIX}${utf8ToBase64(JSON.stringify(envelope))}`;
}

/**
 * Decodes, validates integrity, and migrates a user-pasted Save Code (`LUMEN1:...`
 * or legacy Lumen JSON) into a safe, clamped StorageState without touching existing storage.
 */
export function importSaveCode(rawInput: string): ImportSaveResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, errorCode: 'empty' };
  }
  if (trimmed.length > MAX_SAVE_CODE_LENGTH) {
    return { ok: false, errorCode: 'too_large' };
  }

  let parsed: unknown;
  try {
    if (trimmed.startsWith(SAVE_CODE_PREFIX)) {
      const encodedBody = trimmed.slice(SAVE_CODE_PREFIX.length).replace(/\s+/g, '');
      const jsonText = base64ToUtf8(encodedBody);
      parsed = JSON.parse(jsonText);
    } else if (trimmed.startsWith('{')) {
      parsed = JSON.parse(trimmed);
    } else {
      // Try plain base64 fallback without prefix
      const compact = trimmed.replace(/\s+/g, '');
      const jsonText = base64ToUtf8(compact);
      parsed = JSON.parse(jsonText);
    }
  } catch {
    return { ok: false, errorCode: 'corrupted' };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, errorCode: 'invalid_format' };
  }

  let candidateData: unknown = null;
  let exportedAt: string | null = null;
  let expectedSeal: unknown = null;

  if (parsed.app === 'lumen' && isPlainObject(parsed.data)) {
    candidateData = parsed.data;
    exportedAt = typeof parsed.exportedAt === 'string' ? parsed.exportedAt : null;
    expectedSeal = parsed.integrity;
  } else if (
    isPlainObject(parsed.stats) ||
    isPlainObject(parsed.dailyHistory) ||
    Array.isArray(parsed.recentRounds) ||
    isPlainObject(parsed.bestScores)
  ) {
    candidateData = parsed;
    expectedSeal = parsed._integrity;
  } else {
    return { ok: false, errorCode: 'invalid_format' };
  }

  const migrated = migratePlayerData(candidateData);

  // If a signed backup was edited/tampered with, reject immediately
  if (typeof expectedSeal === 'string' && expectedSeal.length > 0) {
    const scope = parsed.app === 'lumen' ? 'savecode' : 'storage';
    if (!verifyIntegritySeal(buildStorageIntegrityCanonical(migrated), expectedSeal, scope)) {
      return { ok: false, errorCode: 'corrupted' };
    }
  }

  return {
    ok: true,
    state: migrated,
    summary: summarizeState(migrated, exportedAt),
  };
}

/**
 * Computes a domain rating from 0 to 250 for a single round.
 */
export function calculateDomainPoints(metrics: RoundMetrics): number {
  if (metrics.score <= 0 && metrics.correctCount === 0) return 0;

  const bench = GAME_BENCHMARKS[metrics.gameId];
  const scoreRatio = Math.min(metrics.score / bench.targetScore, 1.15);
  const scoreComponent = Math.min(scoreRatio, 1) * 150;

  const accuracyComponent = (Math.max(0, Math.min(100, metrics.accuracy)) / 100) * 62;

  let speedComponent = 0;
  if (metrics.avgReactionMs > 0) {
    const speedRatio = Math.min(bench.idealReactionMs / metrics.avgReactionMs, 1.2);
    speedComponent = Math.min(speedRatio, 1) * 38;
  }

  return Math.round(Math.min(250, scoreComponent + accuracyComponent + speedComponent));
}

export function getTodayRecord(state: StorageState): DailyRecord {
  const today = getLocalDateKey();
  return (
    state.dailyHistory[today] ?? {
      date: today,
      domains: {},
      brainScore: 0,
    }
  );
}

/**
 * Scales total across all 7 drills cleanly onto a 0 - 1000 Daily Brain Score scale.
 */
export function computeDailyBrainScore(domains: Partial<Record<GameId, DailyDomainEntry>>): number {
  let totalPoints = 0;
  for (const game of GAME_LIST) {
    totalPoints += domains[game.id]?.domainPoints ?? 0;
  }
  const maxPossible = GAME_LIST.length * 250;
  return Math.min(1000, Math.round((totalPoints / maxPossible) * 1000));
}

export function recordRoundOutcome(
  currentState: StorageState,
  rawMetrics: RoundMetrics
): { nextState: StorageState; comparison: RoundComparison } {
  // Clamp impossible values (0ms reaction time, negative scores, overflow streaks)
  const metrics = sanitizeRoundMetrics(rawMetrics) ?? rawMetrics;

  const prevStats = currentState.stats[metrics.gameId] ?? createEmptyStats();
  const previousHighScore = prevStats.highScore;
  const previousBestReactionMs = prevStats.bestReactionMs;

  const isNewHighScore = metrics.score > previousHighScore && metrics.score > 0;
  const scoreDelta = metrics.score - previousHighScore;

  const hasValidReaction =
    metrics.avgReactionMs >= ANTI_CHEAT_BOUNDS.MIN_REACTION_MS && metrics.correctCount > 0;
  const isNewBestReaction =
    hasValidReaction &&
    (previousBestReactionMs === null || metrics.avgReactionMs < previousBestReactionMs);
  const reactionDeltaMs =
    hasValidReaction && previousBestReactionMs !== null
      ? metrics.avgReactionMs - previousBestReactionMs
      : null;

  const updatedGameStats: GameStats = {
    highScore: Math.min(
      ANTI_CHEAT_BOUNDS.MAX_SOLO_ROUND_SCORE,
      Math.max(prevStats.highScore, metrics.score)
    ),
    bestReactionMs: hasValidReaction
      ? previousBestReactionMs === null
        ? metrics.avgReactionMs
        : Math.min(previousBestReactionMs, metrics.avgReactionMs)
      : previousBestReactionMs,
    bestAccuracy: Math.min(100, Math.max(prevStats.bestAccuracy, metrics.accuracy)),
    bestStreak: Math.min(
      ANTI_CHEAT_BOUNDS.MAX_SOLO_STREAK,
      Math.max(prevStats.bestStreak, metrics.maxStreak)
    ),
    maxLevel: Math.min(
      ANTI_CHEAT_BOUNDS.MAX_SOLO_LEVEL,
      Math.max(prevStats.maxLevel, metrics.maxLevel)
    ),
    gamesPlayed: prevStats.gamesPlayed + 1,
    lastScore: metrics.score,
  };

  const todayKey = getLocalDateKey();
  const prevToday = getTodayRecord(currentState);
  const previousDailyBrainScore = prevToday.brainScore;

  const existingDomain = prevToday.domains[metrics.gameId];
  const roundDomainPoints = calculateDomainPoints(metrics);

  const updatedDomain: DailyDomainEntry = {
    bestScore: Math.max(existingDomain?.bestScore ?? 0, metrics.score),
    bestAccuracy: Math.max(existingDomain?.bestAccuracy ?? 0, metrics.accuracy),
    bestReactionMs: hasValidReaction
      ? existingDomain?.bestReactionMs != null
        ? Math.min(existingDomain.bestReactionMs, metrics.avgReactionMs)
        : metrics.avgReactionMs
      : existingDomain?.bestReactionMs ?? null,
    roundsPlayed: (existingDomain?.roundsPlayed ?? 0) + 1,
    domainPoints: Math.max(existingDomain?.domainPoints ?? 0, roundDomainPoints),
  };

  const updatedDomains: Partial<Record<GameId, DailyDomainEntry>> = {
    ...prevToday.domains,
    [metrics.gameId]: updatedDomain,
  };

  const dailyBrainScore = computeDailyBrainScore(updatedDomains);

  const updatedToday: DailyRecord = {
    date: todayKey,
    domains: updatedDomains,
    brainScore: dailyBrainScore,
  };

  const existingDailyTasks = currentState.dailyTasks?.[todayKey] ?? [];
  const updatedTodayTasks = existingDailyTasks.includes(metrics.gameId)
    ? existingDailyTasks
    : [...existingDailyTasks, metrics.gameId];

  const earnedRoundXp = Math.min(
    ANTI_CHEAT_BOUNDS.MAX_SINGLE_ROUND_XP,
    Math.max(35, Math.round(35 + metrics.score / 45 + metrics.maxStreak * 3))
  );
  const currentXp = currentState.profile?.xp ?? 0;

  const nextState: StorageState = {
    ...currentState,
    schemaVersion: Math.max(CURRENT_SCHEMA_VERSION, currentState.schemaVersion ?? CURRENT_SCHEMA_VERSION),
    profile: {
      ...currentState.profile,
      xp: Math.min(ANTI_CHEAT_BOUNDS.MAX_PLAYER_XP, currentXp + earnedRoundXp),
    },
    stats: {
      ...currentState.stats,
      [metrics.gameId]: updatedGameStats,
    },
    dailyHistory: {
      ...currentState.dailyHistory,
      [todayKey]: updatedToday,
    },
    dailyTasks: {
      ...(currentState.dailyTasks ?? {}),
      [todayKey]: updatedTodayTasks,
    },
    recentRounds: [...currentState.recentRounds, metrics].slice(-MAX_RECENT_ROUNDS),
  };

  saveStorageState(nextState);

  return {
    nextState,
    comparison: {
      metrics,
      previousHighScore,
      isNewHighScore,
      scoreDelta,
      previousBestReactionMs,
      isNewBestReaction,
      reactionDeltaMs,
      dailyBrainScore,
      previousDailyBrainScore,
      dailyDomainScore: roundDomainPoints,
    },
  };
}

/**
 * Records a completed 1v1 Mind Battle outcome (Win / Loss / Draw) and awards bounded battle XP.
 */
export function recordBattleOutcome(
  currentState: StorageState,
  outcome: 'win' | 'loss' | 'draw',
  xpEarned: number
): StorageState {
  const prev = currentState.battleRecord ?? createEmptyBattleRecord();
  const nextCurrentWinStreak = outcome === 'win' ? prev.currentWinStreak + 1 : 0;
  const nextRecord: BattleRecordStats = {
    wins: prev.wins + (outcome === 'win' ? 1 : 0),
    losses: prev.losses + (outcome === 'loss' ? 1 : 0),
    draws: prev.draws + (outcome === 'draw' ? 1 : 0),
    currentWinStreak: nextCurrentWinStreak,
    bestWinStreak: Math.max(prev.bestWinStreak, nextCurrentWinStreak),
  };

  const safeXp = clampInt(xpEarned, 0, ANTI_CHEAT_BOUNDS.MAX_SINGLE_BATTLE_XP, 0);

  const nextState: StorageState = {
    ...currentState,
    profile: {
      ...currentState.profile,
      xp: Math.min(ANTI_CHEAT_BOUNDS.MAX_PLAYER_XP, (currentState.profile?.xp ?? 0) + safeXp),
    },
    battleRecord: nextRecord,
  };

  saveStorageState(nextState);
  return nextState;
}

/**
 * Records a completed Competitive Exam Arena test, clamps scores to valid syllabus bounds,
 * and awards bounded XP directly into the Player Profile.
 */
export function recordExamOutcome(
  currentState: StorageState,
  result: {
    score: number;
    correctCount: number;
    answeredCount: number;
    accuracy: number;
    xpEarned: number;
    examId: string;
    isFullMock: boolean;
  }
): StorageState {
  const prev = currentState.examStats ?? createEmptyExamStats();
  const safeScore = clampDecimal(result.score, 0, ANTI_CHEAT_BOUNDS.MAX_EXAM_SOLO_SCORE, 0);
  const safeAccuracy = clampInt(result.accuracy, 0, 100, 0);
  const safeAnswered = clampInt(result.answeredCount, 0, 100, 0);
  const safeCorrect = clampInt(result.correctCount, 0, safeAnswered, 0);
  const safeXp = clampInt(result.xpEarned, 0, ANTI_CHEAT_BOUNDS.MAX_SINGLE_EXAM_XP, 0);

  const nextExamStats: ExamStats = {
    testsCompleted: prev.testsCompleted + 1,
    totalQuestionsAnswered: prev.totalQuestionsAnswered + safeAnswered,
    totalCorrect: prev.totalCorrect + safeCorrect,
    bestScore: Math.max(prev.bestScore, safeScore),
    bestAccuracy: Math.max(prev.bestAccuracy, safeAccuracy),
    bestMockScore: result.isFullMock
      ? Math.max(prev.bestMockScore, safeScore)
      : prev.bestMockScore,
    lastExamId: sanitizeDisplayText(result.examId, 'all', 32),
  };

  const nextState: StorageState = {
    ...currentState,
    profile: {
      ...currentState.profile,
      xp: Math.min(ANTI_CHEAT_BOUNDS.MAX_PLAYER_XP, (currentState.profile?.xp ?? 0) + safeXp),
    },
    examStats: nextExamStats,
  };

  saveStorageState(nextState);
  return nextState;
}
