/**
 * Lumen Security, Anti-Cheat & Network Validation Utilities
 *
 * Provides:
 * - Cryptographically secure random ID/room/seed generation
 * - Strict HTTPS URL & display text sanitization
 * - Realistic human/game bounds clamping (reaction time, scores, streaks, XP)
 * - Dual-hash tamper-detection integrity signatures for localStorage & save codes
 * - Sliding-window rate limiters for room matchmaking & P2P messages
 * - Strict schema & anti-spoofing validators for 1v1 Mind Battle & Exam Battle PeerJS payloads
 */

import type { BattlePeerMessage } from './battleEngine';

/* ============================================================================
 * ANTI-CHEAT HUMAN & GAMEPLAY BOUNDS
 * ============================================================================ */

export const ANTI_CHEAT_BOUNDS = {
  /** Fastest realistic human visual/motor reaction time in ms (blocks 0ms / 1ms edits). */
  MIN_REACTION_MS: 120,
  MAX_REACTION_MS: 30_000,

  /** Solo 60-second brain drill upper limits. */
  MAX_SOLO_ROUND_SCORE: 25_000,
  MAX_SOLO_STREAK: 500,
  MAX_SOLO_LEVEL: 200,
  MAX_SOLO_CORRECT: 300,
  MAX_SOLO_WRONG: 300,
  MAX_DAILY_DOMAIN_POINTS: 250,
  MAX_DAILY_BRAIN_SCORE: 1000,

  /** Player progression caps. */
  MAX_PLAYER_XP: 500_000,
  MAX_SINGLE_ROUND_XP: 500,
  MAX_SINGLE_BATTLE_XP: 350,
  MAX_SINGLE_EXAM_XP: 450,

  /** Competitive Exam Arena caps (Full Mock = 100 Qs x 2 marks = 200). */
  MAX_EXAM_SOLO_SCORE: 200,
  MAX_EXAM_BATTLE_QUESTIONS: 10,
  MAX_EXAM_BATTLE_POINTS_PER_Q: 150,
  MAX_EXAM_BATTLE_SPEED_BONUS_PER_Q: 50,
  MAX_EXAM_BATTLE_TOTAL_SCORE: 1500,
  MAX_EXAM_BATTLE_DURATION_SEC: 600,

  /** 1v1 Mind Battle (5 rounds x 10s = 50s total) caps. */
  MAX_MIND_BATTLE_SCORE: 6_000,
  MAX_MIND_BATTLE_SCORE_DELTA: 450,
  MAX_MIND_BATTLE_CORRECT: 60,
  MAX_MIND_BATTLE_WRONG: 60,
  MAX_MIND_BATTLE_POINTS_PER_CORRECT: 240,
} as const;

/* ============================================================================
 * CRYPTOGRAPHICALLY SECURE RANDOMNESS
 * ============================================================================ */

export function secureRandomInt(minInclusive: number, maxInclusive: number): number {
  const min = Math.ceil(minInclusive);
  const max = Math.floor(maxInclusive);
  if (max <= min) return min;
  const range = max - min + 1;

  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const maxUnbiased = Math.floor(0xffffffff / range) * range;
    const buf = new Uint32Array(1);
    for (let i = 0; i < 8; i++) {
      crypto.getRandomValues(buf);
      if (buf[0] < maxUnbiased) {
        return min + (buf[0] % range);
      }
    }
  }
  return min + Math.floor(Math.random() * range);
}

export function secureRandomToken(alphabet: string, length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[secureRandomInt(0, alphabet.length - 1)];
  }
  return out;
}

/* ============================================================================
 * INPUT & URL SANITIZATION
 * ============================================================================ */

/** Strips ASCII/Unicode control characters and trims display strings safely. */
export function sanitizeDisplayText(
  raw: unknown,
  fallback: string,
  maxLength = 24
): string {
  if (typeof raw !== 'string') return fallback;
  // Remove C0/C1 control characters and zero-width spoofing marks
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E]/g, '')
    .trim()
    .slice(0, maxLength);
  return cleaned || fallback;
}

/**
 * Validates that a user/peer-supplied URL uses strict HTTPS only (no http:, javascript:, data:).
 * Blocks cleartext traffic and protocol injection in Capacitor Android WebView.
 */
export function sanitizeHttpsUrl(raw: unknown, maxLength = 500): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > maxLength) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (!parsed.hostname || parsed.hostname.includes(' ')) return null;
    return parsed.toString().slice(0, maxLength);
  } catch {
    return null;
  }
}

export function sanitizeHexColor(raw: unknown, fallback = '#22D3EE'): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  return /^#[0-9A-Fa-f]{6}$/.test(trimmed) ? trimmed : fallback;
}

export function clampReactionMs(raw: unknown): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) return null;
  const rounded = Math.round(raw);
  if (rounded < ANTI_CHEAT_BOUNDS.MIN_REACTION_MS) {
    return ANTI_CHEAT_BOUNDS.MIN_REACTION_MS;
  }
  return Math.min(ANTI_CHEAT_BOUNDS.MAX_REACTION_MS, rounded);
}

export function clampInt(raw: unknown, min: number, max: number, fallback: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  return Math.max(min, Math.min(max, Math.round(raw)));
}

export function clampDecimal(
  raw: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  const rounded = Math.round(raw * 100) / 100;
  return Math.max(min, Math.min(max, rounded));
}

/* ============================================================================
 * DUAL-HASH INTEGRITY SIGNING (LOCALSTORAGE & SAVE-CODE ANTI-TAMPER)
 * ============================================================================ */

const INTEGRITY_SALT_A = 'LMN::v2::cognitive-seal::9f4c2a';
const INTEGRITY_SALT_B = 'LMN::v2::anti-tamper::7b8e1d';

function fnv1a32(input: string, seed = 2166136261): number {
  let h = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function murmurMix32(input: string, seed = 0x9e3779b9): number {
  let h = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    let k = input.charCodeAt(i);
    k = Math.imul(k, 0xcc9e2d51);
    k = (k << 15) | (k >>> 17);
    k = Math.imul(k, 0x1b873593);
    h ^= k;
    h = (h << 13) | (h >>> 19);
    h = Math.imul(h, 5) + 0xe6546b64;
  }
  h ^= input.length;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** Deterministic sorted-key JSON serialization so key order changes never break verification. */
export function stableSerialize(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => stableSerialize(v)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableSerialize(obj[k])}`).join(',')}}`;
}

/** Computes a compact 64-bit dual-hash integrity seal over canonical state or link payloads. */
export function computeIntegritySeal(canonicalPayload: string, scope = 'storage'): string {
  const partA = fnv1a32(`${INTEGRITY_SALT_A}:${scope}:${canonicalPayload}`).toString(36);
  const partB = murmurMix32(`${INTEGRITY_SALT_B}:${scope}:${canonicalPayload}`).toString(36);
  return `v2.${partA}.${partB}`;
}

export function verifyIntegritySeal(
  canonicalPayload: string,
  expectedSeal: unknown,
  scope = 'storage'
): boolean {
  if (typeof expectedSeal !== 'string' || !expectedSeal.startsWith('v2.')) return false;
  const computed = computeIntegritySeal(canonicalPayload, scope);
  if (computed.length !== expectedSeal.length) return false;
  // Constant-time string comparison
  let diff = 0;
  for (let i = 0; i < computed.length; i++) {
    diff |= computed.charCodeAt(i) ^ expectedSeal.charCodeAt(i);
  }
  return diff === 0;
}

/* ============================================================================
 * SLIDING-WINDOW RATE LIMITER (ROOM MATCHMAKING & PEERJS FLOOD PROTECTION)
 * ============================================================================ */

export class SlidingWindowRateLimiter {
  private timestamps: number[] = [];
  private readonly maxEvents: number;
  private readonly windowMs: number;
  private readonly minIntervalMs: number;

  constructor(maxEvents: number, windowMs: number, minIntervalMs = 0) {
    this.maxEvents = maxEvents;
    this.windowMs = windowMs;
    this.minIntervalMs = minIntervalMs;
  }

  public tryConsume(now = Date.now()): { allowed: boolean; retryAfterMs: number } {
    const cutoff = now - this.windowMs;
    this.timestamps = this.timestamps.filter((t) => t > cutoff);

    const last = this.timestamps[this.timestamps.length - 1];
    if (this.minIntervalMs > 0 && last !== undefined && now - last < this.minIntervalMs) {
      return { allowed: false, retryAfterMs: this.minIntervalMs - (now - last) };
    }

    if (this.timestamps.length >= this.maxEvents) {
      const oldest = this.timestamps[0];
      return { allowed: false, retryAfterMs: Math.max(250, oldest + this.windowMs - now) };
    }

    this.timestamps.push(now);
    return { allowed: true, retryAfterMs: 0 };
  }

  public reset(): void {
    this.timestamps = [];
  }
}

/* ============================================================================
 * 1v1 MIND BATTLE PEERJS MESSAGE VALIDATION & ANTI-SPOOFING
 * ============================================================================ */

export interface MindBattleAntiCheatTracker {
  score: number;
  correctCount: number;
  wrongCount: number;
  maxStreak: number;
  handshakeDone: boolean;
  finished: boolean;
}

export function createMindBattleTracker(): MindBattleAntiCheatTracker {
  return {
    score: 0,
    correctCount: 0,
    wrongCount: 0,
    maxStreak: 0,
    handshakeDone: false,
    finished: false,
  };
}

export function validateMindBattlePeerMessage(
  raw: unknown,
  role: 'host' | 'guest',
  tracker: MindBattleAntiCheatTracker,
  validAvatarIds: Set<string>
): BattlePeerMessage | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const type = obj.type;
  if (typeof type !== 'string') return null;

  switch (type) {
    case 'HELLO': {
      // Only host accepts HELLO, and only once before handshake locks
      if (role !== 'host' || tracker.handshakeDone) return null;
      tracker.handshakeDone = true;
      return {
        type: 'HELLO',
        name: sanitizeDisplayText(obj.name, 'Challenger', 24),
        rankLabel: sanitizeDisplayText(obj.rankLabel, 'Challenger', 24),
        accentHex: sanitizeHexColor(obj.accentHex, '#FB7185'),
        avatarId:
          typeof obj.avatarId === 'string' && validAvatarIds.has(obj.avatarId)
            ? obj.avatarId
            : 'prism-falcon',
        photoUrl: sanitizeHttpsUrl(obj.photoUrl),
      };
    }

    case 'MATCH_START': {
      // Only guest accepts MATCH_START, and only once before handshake locks
      if (role !== 'guest' || tracker.handshakeDone) return null;
      const seed =
        typeof obj.seed === 'string'
          ? obj.seed.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16)
          : '';
      if (seed.length < 4) return null;
      tracker.handshakeDone = true;
      return {
        type: 'MATCH_START',
        seed,
        hostName: sanitizeDisplayText(obj.hostName, 'Host', 24),
        hostRank: sanitizeDisplayText(obj.hostRank, 'Challenger', 24),
        hostAccent: sanitizeHexColor(obj.hostAccent, '#FB7185'),
        hostAvatarId:
          typeof obj.hostAvatarId === 'string' && validAvatarIds.has(obj.hostAvatarId)
            ? obj.hostAvatarId
            : 'cyber-fox',
        hostPhotoUrl: sanitizeHttpsUrl(obj.hostPhotoUrl),
      };
    }

    case 'SCORE_UPDATE': {
      if (!tracker.handshakeDone || tracker.finished) return null;
      const rawCorrect = clampInt(
        obj.correctCount,
        tracker.correctCount,
        ANTI_CHEAT_BOUNDS.MAX_MIND_BATTLE_CORRECT,
        tracker.correctCount
      );
      const rawWrong = clampInt(
        obj.wrongCount,
        tracker.wrongCount,
        ANTI_CHEAT_BOUNDS.MAX_MIND_BATTLE_WRONG,
        tracker.wrongCount
      );
      // Cap per-update score jump & enforce realistic ceiling based on correct answers
      const maxAllowedByDelta = tracker.score + ANTI_CHEAT_BOUNDS.MAX_MIND_BATTLE_SCORE_DELTA;
      const maxAllowedByCorrect =
        rawCorrect * ANTI_CHEAT_BOUNDS.MAX_MIND_BATTLE_POINTS_PER_CORRECT;
      const scoreCeiling = Math.min(
        ANTI_CHEAT_BOUNDS.MAX_MIND_BATTLE_SCORE,
        maxAllowedByDelta,
        maxAllowedByCorrect
      );
      const safeScore = clampInt(obj.score, tracker.score, Math.max(tracker.score, scoreCeiling), tracker.score);
      const safeStreak = clampInt(obj.streak, 0, rawCorrect, 0);
      const safeRoundIndex = clampInt(obj.roundIndex, 0, 4, 0);

      tracker.score = safeScore;
      tracker.correctCount = rawCorrect;
      tracker.wrongCount = rawWrong;
      tracker.maxStreak = Math.max(tracker.maxStreak, safeStreak);

      return {
        type: 'SCORE_UPDATE',
        score: safeScore,
        streak: safeStreak,
        roundIndex: safeRoundIndex,
        correctCount: rawCorrect,
        wrongCount: rawWrong,
      };
    }

    case 'MATCH_FINISH': {
      if (!tracker.handshakeDone || tracker.finished) return null;
      const rawCorrect = clampInt(
        obj.correctCount,
        tracker.correctCount,
        ANTI_CHEAT_BOUNDS.MAX_MIND_BATTLE_CORRECT,
        tracker.correctCount
      );
      const rawWrong = clampInt(
        obj.wrongCount,
        tracker.wrongCount,
        ANTI_CHEAT_BOUNDS.MAX_MIND_BATTLE_WRONG,
        tracker.wrongCount
      );
      const maxAllowedByDelta = tracker.score + ANTI_CHEAT_BOUNDS.MAX_MIND_BATTLE_SCORE_DELTA;
      const maxAllowedByCorrect =
        rawCorrect * ANTI_CHEAT_BOUNDS.MAX_MIND_BATTLE_POINTS_PER_CORRECT;
      const scoreCeiling = Math.min(
        ANTI_CHEAT_BOUNDS.MAX_MIND_BATTLE_SCORE,
        maxAllowedByDelta,
        maxAllowedByCorrect
      );
      const safeScore = clampInt(obj.score, tracker.score, Math.max(tracker.score, scoreCeiling), tracker.score);
      const safeMaxStreak = clampInt(obj.maxStreak, tracker.maxStreak, rawCorrect, tracker.maxStreak);

      tracker.score = safeScore;
      tracker.correctCount = rawCorrect;
      tracker.wrongCount = rawWrong;
      tracker.maxStreak = safeMaxStreak;
      tracker.finished = true;

      return {
        type: 'MATCH_FINISH',
        score: safeScore,
        correctCount: rawCorrect,
        wrongCount: rawWrong,
        maxStreak: safeMaxStreak,
      };
    }

    case 'REMATCH_REQUEST': {
      if (!tracker.handshakeDone) return null;
      return { type: 'REMATCH_REQUEST' };
    }

    case 'REMATCH_ACCEPT': {
      if (!tracker.handshakeDone) return null;
      const seed =
        typeof obj.seed === 'string'
          ? obj.seed.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16)
          : '';
      if (seed.length < 4) return null;
      // Reset per-match tracker for the new rematch
      tracker.score = 0;
      tracker.correctCount = 0;
      tracker.wrongCount = 0;
      tracker.maxStreak = 0;
      tracker.finished = false;
      return { type: 'REMATCH_ACCEPT', seed };
    }

    default:
      return null;
  }
}

/* ============================================================================
 * 1v1 EXAM BATTLE PEERJS MESSAGE VALIDATION & ANTI-SPOOFING
 * ============================================================================ */

export interface ExamBattleAntiCheatTracker {
  score: number;
  correctCount: number;
  wrongCount: number;
  answeredCount: number;
  speedBonus: number;
  handshakeDone: boolean;
  finished: boolean;
}

export function createExamBattleTracker(): ExamBattleAntiCheatTracker {
  return {
    score: 0,
    correctCount: 0,
    wrongCount: 0,
    answeredCount: 0,
    speedBonus: 0,
    handshakeDone: false,
    finished: false,
  };
}

export type ValidatedExamPeerMessage =
  | { type: 'EXAM_HELLO'; name: string }
  | {
      type: 'EXAM_START';
      seed: string;
      examId: 'all' | 'ssc-gd' | 'agniveer-gd' | 'kp' | 'wbp';
      subjectId: 'all' | 'gk' | 'math' | 'reasoning' | 'science';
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
  | { type: 'EXAM_REMATCH_REQUEST' }
  | { type: 'EXAM_REMATCH_ACCEPT'; seed: string };

const VALID_EXAM_TARGETS = new Set(['all', 'ssc-gd', 'agniveer-gd', 'kp', 'wbp']);
const VALID_EXAM_SUBJECTS = new Set(['all', 'gk', 'math', 'reasoning', 'science']);

export function validateExamBattlePeerMessage(
  raw: unknown,
  role: 'host' | 'guest',
  tracker: ExamBattleAntiCheatTracker
): ValidatedExamPeerMessage | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const type = obj.type;
  if (typeof type !== 'string') return null;

  switch (type) {
    case 'EXAM_HELLO': {
      if (role !== 'host' || tracker.handshakeDone) return null;
      tracker.handshakeDone = true;
      return {
        type: 'EXAM_HELLO',
        name: sanitizeDisplayText(obj.name, 'Challenger', 24),
      };
    }

    case 'EXAM_START': {
      if (role !== 'guest' || tracker.handshakeDone) return null;
      const seed =
        typeof obj.seed === 'string'
          ? obj.seed.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16)
          : '';
      if (seed.length < 4) return null;
      const examId =
        typeof obj.examId === 'string' && VALID_EXAM_TARGETS.has(obj.examId)
          ? (obj.examId as 'all' | 'ssc-gd' | 'agniveer-gd' | 'kp' | 'wbp')
          : 'all';
      const subjectId =
        typeof obj.subjectId === 'string' && VALID_EXAM_SUBJECTS.has(obj.subjectId)
          ? (obj.subjectId as 'all' | 'gk' | 'math' | 'reasoning' | 'science')
          : 'all';
      const examLevel = clampInt(obj.examLevel, 1, 20, 1);
      tracker.handshakeDone = true;
      return {
        type: 'EXAM_START',
        seed,
        examId,
        subjectId,
        examLevel,
        hostName: sanitizeDisplayText(obj.hostName, 'Host', 24),
      };
    }

    case 'EXAM_SCORE_UPDATE': {
      if (!tracker.handshakeDone || tracker.finished) return null;
      const maxQ = ANTI_CHEAT_BOUNDS.MAX_EXAM_BATTLE_QUESTIONS;
      const safeCorrect = clampInt(obj.correctCount, tracker.correctCount, maxQ, tracker.correctCount);
      const safeWrong = clampInt(
        obj.wrongCount,
        tracker.wrongCount,
        Math.max(tracker.wrongCount, maxQ - safeCorrect),
        tracker.wrongCount
      );
      const minAnswered = safeCorrect + safeWrong;
      const safeAnswered = clampInt(obj.answeredCount, minAnswered, maxQ, minAnswered);

      // Recompute maximum legitimate speed bonus & total score from correctCount
      const maxBonus = safeCorrect * ANTI_CHEAT_BOUNDS.MAX_EXAM_BATTLE_SPEED_BONUS_PER_Q;
      const safeSpeedBonus = clampInt(obj.speedBonus, tracker.speedBonus, Math.max(tracker.speedBonus, maxBonus), tracker.speedBonus);
      const exactMaxScore = safeCorrect * 100 + safeSpeedBonus;
      const safeScore = clampInt(
        obj.score,
        tracker.score,
        Math.min(ANTI_CHEAT_BOUNDS.MAX_EXAM_BATTLE_TOTAL_SCORE, Math.max(tracker.score, exactMaxScore)),
        tracker.score
      );
      const safeAccuracy =
        safeAnswered > 0 ? Math.round((safeCorrect / safeAnswered) * 100) : 0;

      tracker.correctCount = safeCorrect;
      tracker.wrongCount = safeWrong;
      tracker.answeredCount = safeAnswered;
      tracker.speedBonus = safeSpeedBonus;
      tracker.score = safeScore;

      return {
        type: 'EXAM_SCORE_UPDATE',
        score: safeScore,
        correctCount: safeCorrect,
        wrongCount: safeWrong,
        answeredCount: safeAnswered,
        accuracy: safeAccuracy,
        speedBonus: safeSpeedBonus,
      };
    }

    case 'EXAM_FINISH': {
      if (!tracker.handshakeDone || tracker.finished) return null;
      const maxQ = ANTI_CHEAT_BOUNDS.MAX_EXAM_BATTLE_QUESTIONS;
      const safeCorrect = clampInt(obj.correctCount, tracker.correctCount, maxQ, tracker.correctCount);
      const safeWrong = clampInt(
        obj.wrongCount,
        tracker.wrongCount,
        Math.max(tracker.wrongCount, maxQ - safeCorrect),
        tracker.wrongCount
      );
      const minAnswered = safeCorrect + safeWrong;
      const safeAnswered = clampInt(obj.answeredCount, minAnswered, maxQ, minAnswered);

      const maxBonus = safeCorrect * ANTI_CHEAT_BOUNDS.MAX_EXAM_BATTLE_SPEED_BONUS_PER_Q;
      const safeSpeedBonus = clampInt(obj.speedBonus, tracker.speedBonus, Math.max(tracker.speedBonus, maxBonus), tracker.speedBonus);
      const exactMaxScore = safeCorrect * 100 + safeSpeedBonus;
      const safeScore = clampInt(
        obj.score,
        tracker.score,
        Math.min(ANTI_CHEAT_BOUNDS.MAX_EXAM_BATTLE_TOTAL_SCORE, Math.max(tracker.score, exactMaxScore)),
        tracker.score
      );
      const safeAccuracy =
        safeAnswered > 0 ? Math.round((safeCorrect / safeAnswered) * 100) : 0;
      const safeTimeTaken = clampInt(
        obj.timeTakenSec,
        1,
        ANTI_CHEAT_BOUNDS.MAX_EXAM_BATTLE_DURATION_SEC,
        1
      );

      tracker.correctCount = safeCorrect;
      tracker.wrongCount = safeWrong;
      tracker.answeredCount = safeAnswered;
      tracker.speedBonus = safeSpeedBonus;
      tracker.score = safeScore;
      tracker.finished = true;

      return {
        type: 'EXAM_FINISH',
        score: safeScore,
        correctCount: safeCorrect,
        wrongCount: safeWrong,
        answeredCount: safeAnswered,
        accuracy: safeAccuracy,
        speedBonus: safeSpeedBonus,
        timeTakenSec: safeTimeTaken,
      };
    }

    case 'EXAM_REMATCH_REQUEST': {
      if (!tracker.handshakeDone) return null;
      return { type: 'EXAM_REMATCH_REQUEST' };
    }

    case 'EXAM_REMATCH_ACCEPT': {
      if (!tracker.handshakeDone) return null;
      const seed =
        typeof obj.seed === 'string'
          ? obj.seed.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16)
          : '';
      if (seed.length < 4) return null;
      tracker.score = 0;
      tracker.correctCount = 0;
      tracker.wrongCount = 0;
      tracker.answeredCount = 0;
      tracker.speedBonus = 0;
      tracker.finished = false;
      return { type: 'EXAM_REMATCH_ACCEPT', seed };
    }

    default:
      return null;
  }
}
