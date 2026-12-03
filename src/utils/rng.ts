import { GAME_LIST, GameId, Language } from '../types/game';
import {
  ANTI_CHEAT_BOUNDS,
  clampReactionMs,
  sanitizeDisplayText,
  secureRandomToken,
} from './security';

/**
 * Deterministic seeded PRNG (FNV-1a string hash + Mulberry32).
 * Guarantees two players with the same seed get identical puzzles across all 7 drills.
 */
function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class SeededRandom {
  private state: number;

  constructor(seed: string) {
    this.state = hashSeed(seed) || 0x9e3779b9;
  }

  /** Returns a float in [0, 1) */
  public next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Returns an integer in [min, max] inclusive */
  public int(min: number, max: number): number {
    if (max <= min) return min;
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  /** Picks one random element from a non-empty array */
  public pick<T>(items: readonly T[]): T {
    return items[Math.floor(this.next() * items.length)];
  }

  /** Returns a shuffled copy of the array */
  public shuffle<T>(items: readonly T[]): T[] {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
}

const SEED_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateSeedCode(length = 6): string {
  return secureRandomToken(SEED_ALPHABET, length);
}

export interface ChallengePayload {
  gameId: GameId;
  seed: string;
  targetScore: number;
  challengerName: string;
  challengerAccuracy?: number;
  challengerReactionMs?: number;
  challengerLevel?: number;
}

export interface BattleResultReplyPayload {
  gameId: GameId;
  seed: string;
  player1Name: string;
  player1Score: number;
  player1Accuracy?: number;
  player1ReactionMs?: number;
  player1Level?: number;
  player2Name: string;
  player2Score: number;
  player2Accuracy?: number;
  player2ReactionMs?: number;
  player2Level?: number;
}

const VALID_GAME_IDS = new Set<string>(GAME_LIST.map((g) => g.id));
const LINK_INTEGRITY_TAG = 'lumen-1v1-v2';

/** Compact 2-character mode codes so shared links stay short and clean */
const GAME_TO_SHORT_CODE: Record<GameId, string> = {
  'pattern-matrix': 'pm',
  'stroop-reflex': 'sr',
  'quick-math': 'qm',
  'sequence-trail': 'st',
  'dual-n-back': 'dn',
  'logic-deductor': 'ld',
  'odd-one-out': 'oo',
  'chimp-grid': 'cg',
  'laser-bounce': 'lb',
};

const SHORT_CODE_TO_GAME: Record<string, GameId> = {
  pm: 'pattern-matrix',
  sr: 'stroop-reflex',
  qm: 'quick-math',
  st: 'sequence-trail',
  dn: 'dual-n-back',
  ld: 'logic-deductor',
  oo: 'odd-one-out',
  cg: 'chimp-grid',
  lb: 'laser-bounce',
};

function resolveGameId(raw: string | null): GameId | null {
  if (!raw) return null;
  const trimmed = raw.trim().toLowerCase();
  if (SHORT_CODE_TO_GAME[trimmed]) return SHORT_CODE_TO_GAME[trimmed];
  if (VALID_GAME_IDS.has(trimmed)) return trimmed as GameId;
  return null;
}

function getBaseUrl(): string {
  return typeof window !== 'undefined'
    ? `${window.location.origin}${window.location.pathname}`
    : '';
}

function extractQueryString(searchOrUrl: string): string {
  const trimmed = searchOrUrl.trim();
  if (!trimmed) return '';
  if (trimmed.includes('?')) {
    return trimmed.slice(trimmed.indexOf('?'));
  }
  if (!trimmed.startsWith('?') && trimmed.includes('=')) {
    return `?${trimmed}`;
  }
  return trimmed;
}

function parseOptionalInt(raw: string | null | undefined): number | undefined {
  if (raw === null || raw === undefined || raw === '') return undefined;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function toSafeOptionalInt(val: unknown, max?: number): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) return undefined;
  const rounded = Math.round(val);
  return max !== undefined ? Math.min(max, rounded) : rounded;
}

/**
 * Computes a short deterministic integrity checksum over the canonical payload string
 * so casual edits to shared scores are detected and rejected.
 */
function computePayloadChecksum(canonical: string): string {
  return hashSeed(`${LINK_INTEGRITY_TAG}:${canonical}`).toString(36);
}

/**
 * UTF-8 safe URL-friendly Base64 string encoder (handles English + Bengali cleanly).
 */
function encodeUtf8UrlSafeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

/**
 * Decodes a URL-safe Base64 token back into a UTF-8 string.
 */
function decodeUtf8UrlSafeBase64(token: string): string | null {
  try {
    const cleaned = decodeURIComponent(token.trim()).replace(/\s+/g, '');
    if (!cleaned || cleaned.length > 4096) return null;
    const base64 = cleaned.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (base64.length % 4)) % 4;
    const padded = base64 + '='.repeat(padLen);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

function decodeJsonBase64(token: string): Record<string, unknown> | null {
  try {
    const json = decodeUtf8UrlSafeBase64(token);
    if (!json) return null;
    const parsed: unknown = JSON.parse(json);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

/**
 * Builds a clean, short, tamper-resistant 1v1 Challenge URL using compact keys:
 * `?m=<mode>&s=<seed>&p=<player>&sc=<encodedScoreBundle>`
 */
export function buildChallengeUrl(payload: ChallengePayload): string {
  const modeCode = GAME_TO_SHORT_CODE[payload.gameId];
  const seed = payload.seed.trim().toUpperCase().slice(0, 16);
  const player = payload.challengerName.trim().slice(0, 24) || 'Friend';
  const score = Math.max(0, Math.round(payload.targetScore));
  const acc =
    typeof payload.challengerAccuracy === 'number'
      ? Math.max(0, Math.min(100, Math.round(payload.challengerAccuracy)))
      : '';
  const rx =
    typeof payload.challengerReactionMs === 'number' && payload.challengerReactionMs > 0
      ? Math.round(payload.challengerReactionMs)
      : '';
  const lvl =
    typeof payload.challengerLevel === 'number' && payload.challengerLevel > 0
      ? Math.round(payload.challengerLevel)
      : '';

  const canonical = `${payload.gameId}|${seed}|${score}|${player}|${acc}|${rx}|${lvl}`;
  const sig = computePayloadChecksum(canonical);
  const encodedScore = encodeUtf8UrlSafeBase64(`${score},${acc},${rx},${lvl},${sig}`);

  const params = new URLSearchParams();
  params.set('m', modeCode);
  params.set('s', seed);
  params.set('p', player);
  params.set('sc', encodedScore);

  return `${getBaseUrl()}?${params.toString()}`;
}

export function parseChallengeFromQuery(searchOrUrl: string): ChallengePayload | null {
  try {
    const queryString = extractQueryString(searchOrUrl);
    if (!queryString) return null;

    const params = new URLSearchParams(queryString);

    // 1. Primary compact format (?m=...&s=...&p=...&sc=...)
    const compactMode = resolveGameId(params.get('m'));
    const compactSeed = params.get('s');
    const compactScoreToken = params.get('sc');
    if (compactMode && compactSeed && compactScoreToken) {
      // Result replies use the `r.` prefix inside `sc`
      if (compactScoreToken.startsWith('r.')) return null;

      const decoded = decodeUtf8UrlSafeBase64(compactScoreToken);
      if (!decoded) return null;

      const parts = decoded.split(',');
      if (parts.length !== 5) return null;

      const [scoreRaw, accRaw, rxRaw, lvlRaw, sig] = parts;
      const targetScore = parseOptionalInt(scoreRaw);
      if (targetScore === undefined || !sig) return null;

      const seed = compactSeed.trim().toUpperCase().slice(0, 16);
      const challengerName = (params.get('p') || 'Friend').trim().slice(0, 24) || 'Friend';
      const challengerAccuracy = parseOptionalInt(accRaw);
      const challengerReactionMs = parseOptionalInt(rxRaw);
      const challengerLevel = parseOptionalInt(lvlRaw);

      const canonical = `${compactMode}|${seed}|${targetScore}|${challengerName}|${
        challengerAccuracy ?? ''
      }|${challengerReactionMs ?? ''}|${challengerLevel ?? ''}`;
      if (sig !== computePayloadChecksum(canonical)) {
        return null;
      }

      return {
        gameId: compactMode,
        seed,
        targetScore: Math.min(ANTI_CHEAT_BOUNDS.MAX_SOLO_ROUND_SCORE, targetScore),
        challengerName: sanitizeDisplayText(challengerName, 'Friend', 24),
        challengerAccuracy:
          challengerAccuracy !== undefined ? Math.min(100, challengerAccuracy) : undefined,
        challengerReactionMs:
          challengerReactionMs !== undefined
            ? (clampReactionMs(challengerReactionMs) ?? undefined)
            : undefined,
        challengerLevel:
          challengerLevel && challengerLevel > 0
            ? Math.min(ANTI_CHEAT_BOUNDS.MAX_SOLO_LEVEL, challengerLevel)
            : undefined,
      };
    }

    // Reject Result Reply links in previous formats
    if (params.has('r') && !params.has('c') && params.get('ch') !== '1' && !params.has('g')) {
      return null;
    }
    if (params.get('res') === '1') return null;

    // 2. Previous Base64 JSON format (?c=...)
    const encodedToken = params.get('c');
    if (encodedToken) {
      const obj = decodeJsonBase64(encodedToken);
      if (!obj) return null;

      const gameId = typeof obj.g === 'string' ? obj.g : '';
      const seed = typeof obj.s === 'string' ? obj.s.trim().toUpperCase().slice(0, 16) : '';
      const targetScore = toSafeOptionalInt(obj.t);
      const challengerName =
        typeof obj.n === 'string' ? obj.n.trim().slice(0, 24) || 'Friend' : 'Friend';

      if (!VALID_GAME_IDS.has(gameId) || !seed || targetScore === undefined) {
        return null;
      }

      const challengerAccuracy = toSafeOptionalInt(obj.a, 100);
      const challengerReactionMs = toSafeOptionalInt(obj.r);
      const challengerLevel = toSafeOptionalInt(obj.l);

      const canonical = `${gameId}|${seed}|${targetScore}|${challengerName}|${
        challengerAccuracy ?? ''
      }|${challengerReactionMs ?? ''}|${challengerLevel ?? ''}`;
      if (typeof obj.k !== 'string' || obj.k !== computePayloadChecksum(canonical)) {
        return null;
      }

      return {
        gameId: gameId as GameId,
        seed,
        targetScore,
        challengerName,
        challengerAccuracy,
        challengerReactionMs:
          challengerReactionMs && challengerReactionMs > 0 ? challengerReactionMs : undefined,
        challengerLevel: challengerLevel && challengerLevel > 0 ? challengerLevel : undefined,
      };
    }

    // 3. Legacy plaintext fallback (?ch=1&g=...&s=...&t=...)
    const gameId = params.get('g');
    const seed = params.get('s');
    const targetRaw = params.get('t');
    const nameRaw = params.get('n');

    if (!gameId || !VALID_GAME_IDS.has(gameId) || !seed || targetRaw === null) {
      return null;
    }

    const targetScore = Number.parseInt(targetRaw, 10);
    if (!Number.isFinite(targetScore) || targetScore < 0) {
      return null;
    }

    return {
      gameId: gameId as GameId,
      seed: seed.trim().toUpperCase().slice(0, 16),
      targetScore: Math.min(ANTI_CHEAT_BOUNDS.MAX_SOLO_ROUND_SCORE, targetScore),
      challengerName: sanitizeDisplayText(nameRaw, 'Friend', 24),
      challengerAccuracy:
        parseOptionalInt(params.get('a')) !== undefined
          ? Math.min(100, parseOptionalInt(params.get('a'))!)
          : undefined,
      challengerReactionMs: clampReactionMs(parseOptionalInt(params.get('r'))) ?? undefined,
      challengerLevel:
        parseOptionalInt(params.get('l')) !== undefined
          ? Math.min(ANTI_CHEAT_BOUNDS.MAX_SOLO_LEVEL, Math.max(1, parseOptionalInt(params.get('l'))!))
          : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Clean, trustworthy social share copy for 1v1 Challenges (English & বাংলা).
 */
export function buildChallengeShareMessage(
  payload: ChallengePayload,
  gameTitle: string,
  lang: Language = 'en'
): string {
  const scoreLabel = payload.targetScore.toLocaleString();
  if (lang === 'bn') {
    return `🧠 লুমেন মাইন্ড ব্যাটল!\n${payload.challengerName} ${gameTitle}-এ ${scoreLabel} স্কোর করেছেন। আপনি কি এটা ভাঙতে পারবেন? 👇`;
  }
  return `🧠 Lumen Mind Battle!\n${payload.challengerName} scored ${scoreLabel} in ${gameTitle}. Can you beat this? 👇`;
}

export function buildWhatsAppShareUrl(
  payload: ChallengePayload,
  gameTitle: string,
  lang: Language = 'en'
): string {
  const url = buildChallengeUrl(payload);
  const message = buildChallengeShareMessage(payload, gameTitle, lang);
  const text = `${message}\n${url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/**
 * Encodes both Player 1 and Player 2's completed match stats into a short,
 * tamper-resistant Result Reply URL using compact keys:
 * `?m=<mode>&s=<seed>&p=<p1Name>&sc=r.<encodedResultBundle>`
 */
export function buildResultReplyUrl(payload: BattleResultReplyPayload): string {
  const modeCode = GAME_TO_SHORT_CODE[payload.gameId];
  const seed = payload.seed.trim().toUpperCase().slice(0, 16);
  const p1n = payload.player1Name.trim().slice(0, 24) || 'Player 1';
  const p1s = Math.max(0, Math.round(payload.player1Score));
  const p1a =
    typeof payload.player1Accuracy === 'number'
      ? Math.max(0, Math.min(100, Math.round(payload.player1Accuracy)))
      : undefined;
  const p1r =
    typeof payload.player1ReactionMs === 'number' && payload.player1ReactionMs > 0
      ? Math.round(payload.player1ReactionMs)
      : undefined;
  const p1l =
    typeof payload.player1Level === 'number' && payload.player1Level > 0
      ? Math.round(payload.player1Level)
      : undefined;

  const p2n = payload.player2Name.trim().slice(0, 24) || 'Player 2';
  const p2s = Math.max(0, Math.round(payload.player2Score));
  const p2a =
    typeof payload.player2Accuracy === 'number'
      ? Math.max(0, Math.min(100, Math.round(payload.player2Accuracy)))
      : undefined;
  const p2r =
    typeof payload.player2ReactionMs === 'number' && payload.player2ReactionMs > 0
      ? Math.round(payload.player2ReactionMs)
      : undefined;
  const p2l =
    typeof payload.player2Level === 'number' && payload.player2Level > 0
      ? Math.round(payload.player2Level)
      : undefined;

  const canonical = `${payload.gameId}|${seed}|${p1n}|${p1s}|${p1a ?? ''}|${p1r ?? ''}|${
    p1l ?? ''
  }|${p2n}|${p2s}|${p2a ?? ''}|${p2r ?? ''}|${p2l ?? ''}`;
  const sig = computePayloadChecksum(canonical);

  const compactTuple = [
    p1s,
    p1a ?? null,
    p1r ?? null,
    p1l ?? null,
    p2n,
    p2s,
    p2a ?? null,
    p2r ?? null,
    p2l ?? null,
    sig,
  ];

  const encodedBundle = `r.${encodeUtf8UrlSafeBase64(JSON.stringify(compactTuple))}`;

  const params = new URLSearchParams();
  params.set('m', modeCode);
  params.set('s', seed);
  params.set('p', p1n);
  params.set('sc', encodedBundle);

  return `${getBaseUrl()}?${params.toString()}`;
}

export function parseResultReplyFromQuery(searchOrUrl: string): BattleResultReplyPayload | null {
  try {
    const queryString = extractQueryString(searchOrUrl);
    if (!queryString) return null;

    const params = new URLSearchParams(queryString);

    // 1. Primary compact Result Reply format (?m=...&s=...&p=...&sc=r.<base64>)
    const compactMode = resolveGameId(params.get('m'));
    const compactSeed = params.get('s');
    const compactScoreToken = params.get('sc');
    if (compactMode && compactSeed && compactScoreToken?.startsWith('r.')) {
      const jsonText = decodeUtf8UrlSafeBase64(compactScoreToken.slice(2));
      if (!jsonText) return null;

      const parsed: unknown = JSON.parse(jsonText);
      if (!Array.isArray(parsed) || parsed.length !== 10) return null;

      const [p1sRaw, p1aRaw, p1rRaw, p1lRaw, p2nRaw, p2sRaw, p2aRaw, p2rRaw, p2lRaw, sigRaw] =
        parsed;

      const p1s = toSafeOptionalInt(p1sRaw);
      const p2s = toSafeOptionalInt(p2sRaw);
      if (p1s === undefined || p2s === undefined || typeof sigRaw !== 'string') {
        return null;
      }

      const seed = compactSeed.trim().toUpperCase().slice(0, 16);
      const p1n = (params.get('p') || 'Player 1').trim().slice(0, 24) || 'Player 1';
      const p2n =
        typeof p2nRaw === 'string' ? p2nRaw.trim().slice(0, 24) || 'Player 2' : 'Player 2';

      const p1a = toSafeOptionalInt(p1aRaw, 100);
      const p1r = toSafeOptionalInt(p1rRaw);
      const p1l = toSafeOptionalInt(p1lRaw);
      const p2a = toSafeOptionalInt(p2aRaw, 100);
      const p2r = toSafeOptionalInt(p2rRaw);
      const p2l = toSafeOptionalInt(p2lRaw);

      const canonical = `${compactMode}|${seed}|${p1n}|${p1s}|${p1a ?? ''}|${p1r ?? ''}|${
        p1l ?? ''
      }|${p2n}|${p2s}|${p2a ?? ''}|${p2r ?? ''}|${p2l ?? ''}`;
      if (sigRaw !== computePayloadChecksum(canonical)) {
        return null;
      }

      return {
        gameId: compactMode,
        seed,
        player1Name: p1n,
        player1Score: p1s,
        player1Accuracy: p1a,
        player1ReactionMs: p1r && p1r > 0 ? p1r : undefined,
        player1Level: p1l && p1l > 0 ? p1l : undefined,
        player2Name: p2n,
        player2Score: p2s,
        player2Accuracy: p2a,
        player2ReactionMs: p2r && p2r > 0 ? p2r : undefined,
        player2Level: p2l && p2l > 0 ? p2l : undefined,
      };
    }

    // 2. Previous Base64 JSON Result Reply format (?r=...)
    const encodedToken = params.get('r');
    if (encodedToken && !params.has('g') && !params.has('c')) {
      const obj = decodeJsonBase64(encodedToken);
      if (!obj) return null;

      const gameId = typeof obj.g === 'string' ? obj.g : '';
      const seed = typeof obj.s === 'string' ? obj.s.trim().toUpperCase().slice(0, 16) : '';
      const p1n =
        typeof obj.p1n === 'string' ? obj.p1n.trim().slice(0, 24) || 'Player 1' : 'Player 1';
      const p1s = toSafeOptionalInt(obj.p1s);
      const p2n =
        typeof obj.p2n === 'string' ? obj.p2n.trim().slice(0, 24) || 'Player 2' : 'Player 2';
      const p2s = toSafeOptionalInt(obj.p2s);

      if (!VALID_GAME_IDS.has(gameId) || !seed || p1s === undefined || p2s === undefined) {
        return null;
      }

      const p1a = toSafeOptionalInt(obj.p1a, 100);
      const p1r = toSafeOptionalInt(obj.p1r);
      const p1l = toSafeOptionalInt(obj.p1l);
      const p2a = toSafeOptionalInt(obj.p2a, 100);
      const p2r = toSafeOptionalInt(obj.p2r);
      const p2l = toSafeOptionalInt(obj.p2l);

      const canonical = `${gameId}|${seed}|${p1n}|${p1s}|${p1a ?? ''}|${p1r ?? ''}|${
        p1l ?? ''
      }|${p2n}|${p2s}|${p2a ?? ''}|${p2r ?? ''}|${p2l ?? ''}`;
      if (typeof obj.k !== 'string' || obj.k !== computePayloadChecksum(canonical)) {
        return null;
      }

      return {
        gameId: gameId as GameId,
        seed,
        player1Name: p1n,
        player1Score: p1s,
        player1Accuracy: p1a,
        player1ReactionMs: p1r && p1r > 0 ? p1r : undefined,
        player1Level: p1l && p1l > 0 ? p1l : undefined,
        player2Name: p2n,
        player2Score: p2s,
        player2Accuracy: p2a,
        player2ReactionMs: p2r && p2r > 0 ? p2r : undefined,
        player2Level: p2l && p2l > 0 ? p2l : undefined,
      };
    }

    // 3. Legacy plaintext fallback (?res=1&...)
    if (params.get('res') !== '1') return null;

    const gameId = params.get('g');
    const seed = params.get('s');
    const p1s = parseOptionalInt(params.get('p1s'));
    const p2s = parseOptionalInt(params.get('p2s'));

    if (!gameId || !VALID_GAME_IDS.has(gameId) || !seed || p1s === undefined || p2s === undefined) {
      return null;
    }

    return {
      gameId: gameId as GameId,
      seed: seed.trim().toUpperCase().slice(0, 16),
      player1Name: sanitizeDisplayText(params.get('p1n'), 'Player 1', 24),
      player1Score: Math.min(ANTI_CHEAT_BOUNDS.MAX_SOLO_ROUND_SCORE, p1s),
      player1Accuracy:
        parseOptionalInt(params.get('p1a')) !== undefined
          ? Math.min(100, parseOptionalInt(params.get('p1a'))!)
          : undefined,
      player1ReactionMs: clampReactionMs(parseOptionalInt(params.get('p1r'))) ?? undefined,
      player1Level:
        parseOptionalInt(params.get('p1l')) !== undefined
          ? Math.min(ANTI_CHEAT_BOUNDS.MAX_SOLO_LEVEL, Math.max(1, parseOptionalInt(params.get('p1l'))!))
          : undefined,
      player2Name: sanitizeDisplayText(params.get('p2n'), 'Player 2', 24),
      player2Score: Math.min(ANTI_CHEAT_BOUNDS.MAX_SOLO_ROUND_SCORE, p2s),
      player2Accuracy:
        parseOptionalInt(params.get('p2a')) !== undefined
          ? Math.min(100, parseOptionalInt(params.get('p2a'))!)
          : undefined,
      player2ReactionMs: clampReactionMs(parseOptionalInt(params.get('p2r'))) ?? undefined,
      player2Level:
        parseOptionalInt(params.get('p2l')) !== undefined
          ? Math.min(ANTI_CHEAT_BOUNDS.MAX_SOLO_LEVEL, Math.max(1, parseOptionalInt(params.get('p2l'))!))
          : undefined,
    };
  } catch {
    return null;
  }
}

export function buildResultReplyWhatsAppUrl(
  payload: BattleResultReplyPayload,
  gameTitle: string,
  lang: Language = 'en'
): string {
  const url = buildResultReplyUrl(payload);
  const p1Score = payload.player1Score.toLocaleString();
  const p2Score = payload.player2Score.toLocaleString();

  if (lang === 'bn') {
    const line =
      payload.player2Score > payload.player1Score
        ? `🏆 লুমেন মাইন্ড ব্যাটল ফলাফল!\n${gameTitle}-এ ${payload.player2Name}, ${payload.player1Name}-কে হারিয়েছেন (${p2Score} বনাম ${p1Score})! স্কোরকার্ড দেখুন 👇`
        : payload.player2Score < payload.player1Score
          ? `🧠 লুমেন মাইন্ড ব্যাটল ফলাফল!\n${gameTitle}-এ ${payload.player1Name}, ${payload.player2Name}-কে হারিয়েছেন (${p1Score} বনাম ${p2Score})! স্কোরকার্ড দেখুন 👇`
          : `🤝 লুমেন মাইন্ড ব্যাটল ফলাফল!\n${gameTitle}-এ ${payload.player2Name} ও ${payload.player1Name} ${p2Score} স্কোরে ড্র করেছেন! স্কোরকার্ড দেখুন 👇`;

    return `https://wa.me/?text=${encodeURIComponent(`${line}\n${url}`)}`;
  }

  const line =
    payload.player2Score > payload.player1Score
      ? `🏆 Lumen Mind Battle Result!\n${payload.player2Name} beat ${payload.player1Name} in ${gameTitle} (${p2Score} vs ${p1Score})! See the scorecard 👇`
      : payload.player2Score < payload.player1Score
        ? `🧠 Lumen Mind Battle Result!\n${payload.player1Name} won against ${payload.player2Name} in ${gameTitle} (${p1Score} vs ${p2Score})! See the scorecard 👇`
        : `🤝 Lumen Mind Battle Result!\n${payload.player2Name} & ${payload.player1Name} tied at ${p2Score} in ${gameTitle}! See the scorecard 👇`;

  return `https://wa.me/?text=${encodeURIComponent(`${line}\n${url}`)}`;
}
