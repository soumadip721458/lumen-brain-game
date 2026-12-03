import { Language } from '../types/game';
import { SeededRandom } from './rng';
import { secureRandomInt } from './security';

export type BattleRoundKind = 'quick-math' | 'stroop-reflex' | 'pattern-memory' | 'logic';
export type AIDifficulty = 'easy' | 'medium' | 'hard';
export type BattleModeType = 'quick-online' | 'friend-p2p' | 'vs-ai';

export interface BattlePlayerProfile {
  name: string;
  initials: string;
  accentHex: string;
  rankLabel: string;
  isBot: boolean;
  difficulty?: AIDifficulty;
  avatarId?: string;
  photoUrl?: string | null;
}

export interface BattleRoundDef {
  roundNumber: number; // 1..5
  kind: BattleRoundKind;
  isBonusFinal: boolean;
  pointsMultiplier: number;
  titleEn: string;
  titleBn: string;
}

export interface MathQuestion {
  kind: 'quick-math';
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface StroopQuestion {
  kind: 'stroop-reflex';
  wordEn: string;
  wordBn: string;
  inkHex: string;
  options: Array<{ id: string; labelEn: string; labelBn: string; hex: string }>;
  correctIndex: number;
}

export interface PatternQuestion {
  kind: 'pattern-memory';
  gridSize: 3;
  targets: number[];
  memorizeMs: number;
}

export interface LogicQuestion {
  kind: 'logic';
  cluesEn: string[];
  cluesBn: string[];
  questionEn: string;
  questionBn: string;
  optionsEn: string[];
  optionsBn: string[];
  correctIndex: number;
}

export type BattleQuestion =
  | MathQuestion
  | StroopQuestion
  | PatternQuestion
  | LogicQuestion;

export interface BattleFinalStats {
  score: number;
  correctCount: number;
  wrongCount: number;
  maxStreak: number;
}

export type BattlePeerMessage =
  | {
      type: 'HELLO';
      name: string;
      rankLabel: string;
      accentHex: string;
      avatarId?: string;
      photoUrl?: string | null;
    }
  | {
      type: 'MATCH_START';
      seed: string;
      hostName: string;
      hostRank: string;
      hostAccent: string;
      hostAvatarId?: string;
      hostPhotoUrl?: string | null;
    }
  | {
      type: 'SCORE_UPDATE';
      score: number;
      streak: number;
      roundIndex: number;
      correctCount: number;
      wrongCount: number;
    }
  | {
      type: 'MATCH_FINISH';
      score: number;
      correctCount: number;
      wrongCount: number;
      maxStreak: number;
    }
  | {
      type: 'REMATCH_REQUEST';
    }
  | {
      type: 'REMATCH_ACCEPT';
      seed: string;
    };

export const BATTLE_TOTAL_ROUNDS = 5;
export const BATTLE_ROUND_SECONDS = 10;
export const PEER_ROOM_PREFIX = 'lumen-1v1-room-';
export const PEER_QUICK_LOBBY_PREFIX = 'lumen-1v1-quick-';

export const BATTLE_ROUNDS: BattleRoundDef[] = [
  {
    roundNumber: 1,
    kind: 'quick-math',
    isBonusFinal: false,
    pointsMultiplier: 1.0,
    titleEn: 'Quick Math',
    titleBn: 'কুইক ম্যাথ',
  },
  {
    roundNumber: 2,
    kind: 'stroop-reflex',
    isBonusFinal: false,
    pointsMultiplier: 1.0,
    titleEn: 'Stroop Reflex',
    titleBn: 'স্ট্রুপ রিফ্লেক্স',
  },
  {
    roundNumber: 3,
    kind: 'pattern-memory',
    isBonusFinal: false,
    pointsMultiplier: 1.1,
    titleEn: 'Pattern Memory',
    titleBn: 'প্যাটার্ন মেমোরি',
  },
  {
    roundNumber: 4,
    kind: 'logic',
    isBonusFinal: false,
    pointsMultiplier: 1.15,
    titleEn: 'Logic Sprint',
    titleBn: 'লজিক স্প্রিন্ট',
  },
  {
    roundNumber: 5,
    kind: 'quick-math',
    isBonusFinal: true,
    pointsMultiplier: 1.5,
    titleEn: 'Final Lightning',
    titleBn: 'ফাইনাল স্প্রিন্ট',
  },
];

export function generateRoomCode(): string {
  return String(secureRandomInt(1000, 9999));
}

export function getInitials(name: string): string {
  const clean = name.trim();
  if (!clean) return 'P1';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

const BOT_ROSTER: Array<{
  name: string;
  accentHex: string;
  avatarId: string;
  rankEn: string;
  rankBn: string;
}> = [
  { name: 'Aarav K.', accentHex: '#22D3EE', avatarId: 'cyber-fox', rankEn: 'Tactician', rankBn: 'কৌশলী' },
  { name: 'Nadia R.', accentHex: '#34D399', avatarId: 'laser-wolf', rankEn: 'Mastermind', rankBn: 'মাস্টারমাইন্ড' },
  { name: 'Rohan D.', accentHex: '#FBBF24', avatarId: 'plasma-dragon', rankEn: 'Thinker', rankBn: 'চিন্তাবিদ' },
  { name: 'Sadia M.', accentHex: '#A78BFA', avatarId: 'neon-owl', rankEn: 'Tactician', rankBn: 'কৌশলী' },
  { name: 'Zayan H.', accentHex: '#38BDF8', avatarId: 'spark-bot', rankEn: 'Thinker', rankBn: 'চিন্তাবিদ' },
  { name: 'Maya T.', accentHex: '#FB7185', avatarId: 'prism-falcon', rankEn: 'Mastermind', rankBn: 'মাস্টারমাইন্ড' },
  { name: 'Kabir S.', accentHex: '#2DD4BF', avatarId: 'astro-knight', rankEn: 'Tactician', rankBn: 'কৌশলী' },
  { name: 'Elena V.', accentHex: '#F59E0B', avatarId: 'apex-crown', rankEn: 'Grandmaster', rankBn: 'গ্র্যান্ডমাস্টার' },
];

export function pickSmartBotProfile(
  difficulty: AIDifficulty,
  lang: Language,
  isQuickMatch: boolean
): BattlePlayerProfile {
  const pick = BOT_ROSTER[Math.floor(Math.random() * BOT_ROSTER.length)];
  const diffLabelEn =
    difficulty === 'easy' ? 'Easy AI' : difficulty === 'hard' ? 'Hard AI' : 'Medium AI';
  const diffLabelBn =
    difficulty === 'easy' ? 'সহজ AI' : difficulty === 'hard' ? 'কঠিন AI' : 'মাঝারি AI';

  if (isQuickMatch) {
    return {
      name: pick.name,
      initials: getInitials(pick.name),
      accentHex: pick.accentHex,
      avatarId: pick.avatarId,
      photoUrl: null,
      rankLabel: lang === 'bn' ? pick.rankBn : pick.rankEn,
      isBot: true,
      difficulty,
    };
  }

  return {
    name: lang === 'bn' ? `লুমেন বট (${diffLabelBn})` : `Lumen Bot (${diffLabelEn})`,
    initials: 'AI',
    accentHex:
      difficulty === 'hard' ? '#FB7185' : difficulty === 'medium' ? '#FBBF24' : '#34D399',
    avatarId:
      difficulty === 'hard' ? 'plasma-dragon' : difficulty === 'medium' ? 'spark-bot' : 'cipher-ghost',
    photoUrl: null,
    rankLabel: lang === 'bn' ? diffLabelBn : diffLabelEn,
    isBot: true,
    difficulty,
  };
}

export function getAIProfileParams(difficulty: AIDifficulty): {
  minDelayMs: number;
  maxDelayMs: number;
  accuracy: number;
} {
  switch (difficulty) {
    case 'easy':
      return { minDelayMs: 2100, maxDelayMs: 3600, accuracy: 0.68 };
    case 'medium':
      return { minDelayMs: 1350, maxDelayMs: 2450, accuracy: 0.82 };
    case 'hard':
      return { minDelayMs: 850, maxDelayMs: 1650, accuracy: 0.92 };
  }
}

export function buildBattleRoomInviteUrl(roomCode: string): string {
  if (typeof window === 'undefined') return '';
  const base = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams();
  params.set('room', roomCode);
  return `${base}?${params.toString()}`;
}

export function parseBattleRoomFromQuery(search: string): string | null {
  try {
    const params = new URLSearchParams(search);
    const room = params.get('room');
    if (room && /^\d{4}$/.test(room.trim())) {
      return room.trim();
    }
    return null;
  } catch {
    return null;
  }
}

export function buildRoomWhatsAppUrl(
  roomCode: string,
  hostName: string,
  lang: Language
): string {
  const url = buildBattleRoomInviteUrl(roomCode);
  const text =
    lang === 'bn'
      ? `⚔️ লুমেন ১ বনাম ১ মাইন্ড ব্যাটেল!\n${hostName} আপনাকে রুম #${roomCode}-এ লাইভ ব্রেইন যুদ্ধে আমন্ত্রণ জানিয়েছেন। এখনই যোগ দিন 👇\n${url}`
      : `⚔️ Lumen 1v1 Mind Battle!\n${hostName} invited you to a live 5-round brain duel in Room #${roomCode}. Tap to join now 👇\n${url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildBattleResultShareText(
  playerName: string,
  playerScore: number,
  opponentName: string,
  opponentScore: number,
  lang: Language
): string {
  const url =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';
  const pScore = playerScore.toLocaleString();
  const oScore = opponentScore.toLocaleString();
  if (lang === 'bn') {
    const headline =
      playerScore > opponentScore
        ? `🏆 লুমেন ১ বনাম ১ মাইন্ড ব্যাটেলে বিজয়! আমি ${opponentName}-কে ${pScore} বনাম ${oScore} স্কোরে হারিয়েছি।`
        : playerScore < opponentScore
          ? `⚔️ লুমেন ১ বনাম ১ মাইন্ড ব্যাটেল! আমি ${pScore} স্কোর করেছি (${opponentName}: ${oScore})।`
          : `🤝 লুমেন ১ বনাম ১ মাইন্ড ব্যাটেলে ${pScore} স্কোরে ড্র হয়েছে!`;
    return `${headline}\nতুমি কি আমাকে হারাতে পারবে? 👇\n${url}`;
  }
  const headline =
    playerScore > opponentScore
      ? `🏆 Victory in Lumen 1v1 Mind Battle! ${playerName} beat ${opponentName} (${pScore} vs ${oScore}).`
      : playerScore < opponentScore
        ? `⚔️ Lumen 1v1 Mind Battle! ${playerName} scored ${pScore} against ${opponentName} (${oScore}).`
        : `🤝 Tied at ${pScore} in Lumen 1v1 Mind Battle!`;
  return `${headline}\nThink you can beat me? 👇\n${url}`;
}

/* ============================================================================
 * SEEDED QUESTION GENERATORS (IDENTICAL FOR BOTH PLAYERS IN REAL TIME)
 * ============================================================================ */

const STROOP_COLORS = [
  { id: 'cyan', labelEn: 'Cyan', labelBn: 'সায়ান', hex: '#22D3EE' },
  { id: 'rose', labelEn: 'Red', labelBn: 'লাল', hex: '#FB7185' },
  { id: 'emerald', labelEn: 'Green', labelBn: 'সবুজ', hex: '#34D399' },
  { id: 'amber', labelEn: 'Yellow', labelBn: 'হলুদ', hex: '#FBBF24' },
  { id: 'violet', labelEn: 'Purple', labelBn: 'বেগুনি', hex: '#A78BFA' },
];

function generateMathQuestion(rng: SeededRandom, intensity: number): MathQuestion {
  const roll = rng.next();
  let prompt = '';
  let answer = 0;

  if (roll < 0.35) {
    const a = rng.int(8, 22 + intensity * 6);
    const b = rng.int(6, 19 + intensity * 5);
    prompt = `${a} + ${b}`;
    answer = a + b;
  } else if (roll < 0.65) {
    const a = rng.int(18, 42 + intensity * 7);
    const b = rng.int(6, a - 4);
    prompt = `${a} − ${b}`;
    answer = a - b;
  } else if (roll < 0.88) {
    const a = rng.int(3, 9 + Math.min(4, intensity));
    const b = rng.int(3, 9);
    prompt = `${a} × ${b}`;
    answer = a * b;
  } else {
    const a = rng.int(3, 8);
    const b = rng.int(2, 7);
    const c = rng.int(4, 15);
    prompt = `(${a} × ${b}) + ${c}`;
    answer = a * b + c;
  }

  const distractors = new Set<number>();
  const offsets = [-10, -4, -3, -2, -1, 1, 2, 3, 4, 10];
  let guard = 0;
  while (distractors.size < 3 && guard < 40) {
    guard++;
    const delta = rng.pick(offsets);
    const candidate = answer + delta;
    if (candidate > 0 && candidate !== answer) {
      distractors.add(candidate);
    }
  }
  while (distractors.size < 3) {
    distractors.add(answer + distractors.size + 5);
  }

  const allVals = rng.shuffle([answer, ...Array.from(distractors)]);
  const correctIndex = allVals.indexOf(answer);

  return {
    kind: 'quick-math',
    prompt,
    options: allVals.map(String),
    correctIndex,
  };
}

function generateStroopQuestion(rng: SeededRandom): StroopQuestion {
  const chosenPool = rng.shuffle(STROOP_COLORS).slice(0, 4);
  const inkChoice = rng.pick(chosenPool);
  const wordCandidates = chosenPool.filter((c) => c.id !== inkChoice.id);
  const wordChoice = rng.next() < 0.82 ? rng.pick(wordCandidates) : inkChoice;

  const options = rng.shuffle(chosenPool);
  const correctIndex = options.findIndex((o) => o.id === inkChoice.id);

  return {
    kind: 'stroop-reflex',
    wordEn: wordChoice.labelEn.toUpperCase(),
    wordBn: wordChoice.labelBn,
    inkHex: inkChoice.hex,
    options,
    correctIndex,
  };
}

function generatePatternQuestion(rng: SeededRandom, qIndex: number): PatternQuestion {
  const targetCount = qIndex >= 2 ? 4 : 3;
  const cells = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, targetCount);
  return {
    kind: 'pattern-memory',
    gridSize: 3,
    targets: cells,
    memorizeMs: 1050,
  };
}

const LOGIC_NAMES_EN = ['Ava', 'Leo', 'Mia', 'Kai', 'Zoe', 'Max', 'Nia', 'Eli'];
const LOGIC_NAMES_BN = ['আভা', 'লিও', 'মিয়া', 'কাই', 'জোয়া', 'ম্যাক্স', 'নিয়া', 'ইলি'];

function generateLogicQuestion(rng: SeededRandom): LogicQuestion {
  const mode = rng.int(0, 2);

  if (mode === 0) {
    // 3-person ordering chain (A > B > C, plus 4th distractor D)
    const idxs = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 4);
    const [a, b, c, d] = idxs;
    const askHighest = rng.next() < 0.5;
    const cluesEn = rng.shuffle([
      `${LOGIC_NAMES_EN[a]} > ${LOGIC_NAMES_EN[b]}`,
      `${LOGIC_NAMES_EN[b]} > ${LOGIC_NAMES_EN[c]}`,
      `${LOGIC_NAMES_EN[c]} > ${LOGIC_NAMES_EN[d]}`,
    ]);
    const cluesBn = rng.shuffle([
      `${LOGIC_NAMES_BN[a]} > ${LOGIC_NAMES_BN[b]}`,
      `${LOGIC_NAMES_BN[b]} > ${LOGIC_NAMES_BN[c]}`,
      `${LOGIC_NAMES_BN[c]} > ${LOGIC_NAMES_BN[d]}`,
    ]);

    const optionIdxs = rng.shuffle([a, b, c, d]);
    const targetIdx = askHighest ? a : d;

    return {
      kind: 'logic',
      cluesEn,
      cluesBn,
      questionEn: askHighest ? 'Who has the highest value?' : 'Who has the lowest value?',
      questionBn: askHighest ? 'কার মান সবচেয়ে বড়?' : 'কার মান সবচেয়ে ছোট?',
      optionsEn: optionIdxs.map((i) => LOGIC_NAMES_EN[i]),
      optionsBn: optionIdxs.map((i) => LOGIC_NAMES_BN[i]),
      correctIndex: optionIdxs.indexOf(targetIdx),
    };
  }

  if (mode === 1) {
    // Number sequence deduction
    const start = rng.int(2, 12);
    const step = rng.int(3, 9);
    const seq = [start, start + step, start + step * 2, start + step * 3];
    const answer = start + step * 4;
    const distractors = [answer - step + 1, answer + 2, answer + step - 1].filter(
      (v) => v !== answer && v > 0
    );
    while (distractors.length < 3) distractors.push(answer + distractors.length + 3);
    const opts = rng.shuffle([answer, ...distractors.slice(0, 3)]);

    return {
      kind: 'logic',
      cluesEn: [`${seq.join(' , ')} , ?`],
      cluesBn: [`${seq.join(' , ')} , ?`],
      questionEn: 'Find the next number in the sequence',
      questionBn: 'ধারার পরবর্তী সংখ্যাটি কত?',
      optionsEn: opts.map(String),
      optionsBn: opts.map(String),
      correctIndex: opts.indexOf(answer),
    };
  }

  // Doubling / geometric or alternating step sequence
  const base = rng.int(2, 5);
  const seq = [base, base * 2, base * 4, base * 8];
  const answer = base * 16;
  const opts = rng.shuffle([answer, answer - base * 2, answer + base * 4, answer - base]);

  return {
    kind: 'logic',
    cluesEn: [`${seq.join(' → ')} → ?`],
    cluesBn: [`${seq.join(' → ')} → ?`],
    questionEn: 'Complete the pattern rule',
    questionBn: 'প্যাটার্নের পরবর্তী মান বেছে নিন',
    optionsEn: opts.map(String),
    optionsBn: opts.map(String),
    correctIndex: opts.indexOf(answer),
  };
}

/**
 * Deterministically builds question `qIndex` for `roundIndex` (0..4) using the shared match `seed`.
 * Round 5 (Final Lightning) alternates rapidly between Quick Math, Stroop Reflex, and Logic!
 */
export function generateBattleQuestion(
  seed: string,
  roundIndex: number,
  qIndex: number
): BattleQuestion {
  const rng = new SeededRandom(`${seed}:battle:r${roundIndex}:q${qIndex}`);
  const roundDef = BATTLE_ROUNDS[roundIndex] ?? BATTLE_ROUNDS[0];

  if (roundDef.isBonusFinal) {
    const cycle: BattleRoundKind[] = ['quick-math', 'stroop-reflex', 'logic'];
    const pickedKind = cycle[qIndex % cycle.length];
    if (pickedKind === 'quick-math') return generateMathQuestion(rng, 2 + (qIndex % 3));
    if (pickedKind === 'stroop-reflex') return generateStroopQuestion(rng);
    return generateLogicQuestion(rng);
  }

  switch (roundDef.kind) {
    case 'quick-math':
      return generateMathQuestion(rng, 1 + Math.floor(qIndex / 2));
    case 'stroop-reflex':
      return generateStroopQuestion(rng);
    case 'pattern-memory':
      return generatePatternQuestion(rng, qIndex);
    case 'logic':
      return generateLogicQuestion(rng);
  }
}

export function calculateBattleXpAndRank(
  playerScore: number,
  opponentScore: number,
  maxStreak: number,
  accuracy: number
): {
  outcome: 'win' | 'loss' | 'draw';
  xpEarned: number;
  badgeEn: string;
  badgeBn: string;
  badgeAccent: string;
} {
  const outcome: 'win' | 'loss' | 'draw' =
    playerScore > opponentScore
      ? 'win'
      : playerScore < opponentScore
        ? 'loss'
        : 'draw';

  const baseXp = outcome === 'win' ? 140 : outcome === 'draw' ? 85 : 45;
  const bonusXp = Math.round(maxStreak * 6 + (accuracy / 100) * 35);
  const xpEarned = baseXp + bonusXp;

  if (outcome === 'win' && playerScore >= 1400) {
    return {
      outcome,
      xpEarned,
      badgeEn: 'Apex Champion',
      badgeBn: 'অ্যাপেক্স চ্যাম্পিয়ন',
      badgeAccent: 'text-amber-300',
    };
  }
  if (outcome === 'win') {
    return {
      outcome,
      xpEarned,
      badgeEn: 'Arena Victor',
      badgeBn: 'অ্যারেনা বিজয়ী',
      badgeAccent: 'text-emerald-300',
    };
  }
  if (outcome === 'draw') {
    return {
      outcome,
      xpEarned,
      badgeEn: 'Matched Minds',
      badgeBn: 'সমান প্রতিদ্বন্দ্বী',
      badgeAccent: 'text-cyan-300',
    };
  }
  return {
    outcome,
    xpEarned,
    badgeEn: 'Rising Challenger',
    badgeBn: 'উদীয়মান যোদ্ধা',
    badgeAccent: 'text-violet-300',
  };
}
