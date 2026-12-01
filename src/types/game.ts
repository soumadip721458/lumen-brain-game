export type Language = 'en' | 'bn';

export type GameId =
  | 'pattern-matrix'
  | 'stroop-reflex'
  | 'quick-math'
  | 'sequence-trail'
  | 'dual-n-back'
  | 'logic-deductor'
  | 'odd-one-out'
  | 'chimp-grid'
  | 'laser-bounce';

export type GamePhase =
  | 'HOME'
  | 'PROFILE'
  | 'MIND_BATTLE'
  | 'EXAM_ARENA'
  | 'CHALLENGE_INTRO'
  | 'PASS_PLAY_HANDOFF'
  | 'PLAYING'
  | 'PAUSED'
  | 'SUMMARY'
  | 'BATTLE_SUMMARY';

export type AccentTone = 'cyan' | 'emerald' | 'amber' | 'sky' | 'violet' | 'teal' | 'rose';

export interface GameMeta {
  id: GameId;
  title: string;
  domain: string;
  description: string;
  accent: AccentTone;
  controlsHint: string;
}

export interface RoundMetrics {
  gameId: GameId;
  seed: string;
  score: number;
  correctCount: number;
  wrongCount: number;
  accuracy: number; // 0 - 100 integer
  avgReactionMs: number; // 0 if no responses
  maxStreak: number;
  startLevel: number;
  endLevel: number;
  maxLevel: number;
  completedAt: string;
}

export interface RoundComparison {
  metrics: RoundMetrics;
  previousHighScore: number;
  isNewHighScore: boolean;
  scoreDelta: number;
  previousBestReactionMs: number | null;
  isNewBestReaction: boolean;
  reactionDeltaMs: number | null;
  dailyBrainScore: number;
  previousDailyBrainScore: number;
  dailyDomainScore: number;
}

export interface GameStats {
  highScore: number;
  bestReactionMs: number | null;
  bestAccuracy: number;
  bestStreak: number;
  maxLevel: number;
  gamesPlayed: number;
  lastScore: number | null;
}

export interface DailyDomainEntry {
  bestScore: number;
  bestAccuracy: number;
  bestReactionMs: number | null;
  roundsPlayed: number;
  domainPoints: number; // 0 - 250
}

export interface DailyRecord {
  date: string; // YYYY-MM-DD
  domains: Partial<Record<GameId, DailyDomainEntry>>;
  brainScore: number; // 0 - 1000
}

export type SocialAuthProvider = 'guest' | 'google' | 'facebook';
export type CosmeticThemeId =
  | 'classic-cyan'
  | 'cyber-emerald'
  | 'crimson-matrix'
  | 'royal-void';
export type AvatarFrameId =
  | 'default'
  | 'glowing-gold'
  | 'animated-plasma'
  | 'grandmaster-crown';

export interface PlayerProfileState {
  guestId: string;
  avatarId: string;
  photoUrl: string | null;
  selectedTitleId: string;
  equippedThemeId: CosmeticThemeId;
  equippedFrameId: AvatarFrameId;
  hardcoreSuddenDeath: boolean;
  lastCelebratedLevel: number;
  provider: SocialAuthProvider;
  socialEmail?: string;
  linkedAt?: string;
  xp: number;
}

export interface BattleRecordStats {
  wins: number;
  losses: number;
  draws: number;
  currentWinStreak: number;
  bestWinStreak: number;
}

export interface ExamStats {
  testsCompleted: number;
  totalQuestionsAnswered: number;
  totalCorrect: number;
  bestScore: number;
  bestAccuracy: number;
  bestMockScore: number;
  lastExamId?: string;
}

export interface StorageState {
  schemaVersion: number;
  version: number;
  muted: boolean;
  vibrationEnabled: boolean;
  language: Language;
  playerName: string;
  autoAdvance: boolean;
  profile: PlayerProfileState;
  battleRecord: BattleRecordStats;
  examStats?: ExamStats;
  stats: Record<GameId, GameStats>;
  dailyHistory: Record<string, DailyRecord>;
  dailyTasks: Record<string, string[]>;
  recentRounds: RoundMetrics[];
  /** Preserves stats for unknown/future game IDs across schema updates */
  extraStats?: Record<string, GameStats>;
  /** Preserves unknown top-level fields from future versions across updates */
  extraFields?: Record<string, unknown>;
}

export interface LiveGameState {
  score: number;
  streak: number;
  multiplier: number;
  level: number;
  correctCount: number;
  wrongCount: number;
  reactionSamples: number[];
  maxStreak: number;
  maxLevel: number;
}

export interface ScorePopup {
  id: number;
  text: string;
  tone: 'positive' | 'negative' | 'level';
}

export interface MiniGameAction {
  correct: boolean;
  basePoints: number;
  reactionMs?: number;
  levelDelta?: number;
  popupLabel?: string;
  suppressSound?: boolean;
}

export interface MiniGameProps {
  seed: string;
  paused: boolean;
  level: number;
  streak: number;
  onRecordAction: (action: MiniGameAction) => void;
  onEndRoundEarly?: () => void;
}

export type SessionMode =
  | { type: 'SOLO' }
  | {
      type: 'SEEDED_CREATE';
      playerName: string;
    }
  | {
      type: 'VS_LINK';
      playerName: string;
      opponentName: string;
      targetScore: number;
      opponentAccuracy?: number;
      opponentReactionMs?: number;
      opponentLevel?: number;
    }
  | {
      type: 'PASS_PLAY';
      player1Name: string;
      player2Name: string;
      activePlayer: 1 | 2;
      player1Result?: RoundMetrics;
    };

export interface BattlePlayerSnapshot {
  name: string;
  score: number;
  accuracy?: number;
  reactionMs?: number;
  maxLevel?: number;
}

export interface BattleSummaryData {
  mode: 'VS_LINK' | 'PASS_PLAY' | 'RESULT_REPLY';
  gameId: GameId;
  seed: string;
  player1: BattlePlayerSnapshot;
  player2: BattlePlayerSnapshot;
  viewerSide: 1 | 2 | 'BOTH';
  dailyComparison?: RoundComparison;
}

export const GAME_LIST: GameMeta[] = [
  {
    id: 'pattern-matrix',
    title: 'Pattern Matrix',
    domain: 'Visual Memory',
    description: 'Memorize luminous tile constellations and reconstruct them from recall as grids scale infinitely.',
    accent: 'cyan',
    controlsHint: 'Tap remembered tiles · Esc Pause · M Mute',
  },
  {
    id: 'stroop-reflex',
    title: 'Stroop Reflex',
    domain: 'Focus & Impulse Control',
    description: 'Override reading habits by tapping the ink color instead of the written word under rising pressure.',
    accent: 'emerald',
    controlsHint: 'Tap color or press 1–6 · Esc Pause · M Mute',
  },
  {
    id: 'quick-math',
    title: 'Quick Math Sprint',
    domain: 'Mental Arithmetic',
    description: 'Solve rapid-fire equations from core arithmetic to multi-step algebra with infinite scaling.',
    accent: 'amber',
    controlsHint: 'Tap answer or press 1–4 · Esc Pause · M Mute',
  },
  {
    id: 'sequence-trail',
    title: 'Sequence Trail',
    domain: 'Working Memory & Speed',
    description: 'Trace scattered numbers, letters, alternating chains, and skip-sequences as fast as possible.',
    accent: 'sky',
    controlsHint: 'Tap nodes in sequence · Esc Pause · M Mute',
  },
  {
    id: 'dual-n-back',
    title: 'Dual N-Back Lite',
    domain: 'Working Memory',
    description: 'Track a moving luminous tile on a 3×3 grid and tap Match whenever its position repeats N steps back.',
    accent: 'violet',
    controlsHint: 'Tap Match or press Space · Esc Pause · M Mute',
  },
  {
    id: 'logic-deductor',
    title: 'Logic Deductor',
    domain: 'Critical Thinking',
    description: 'Crack rapid-fire deductive chains, syllogisms, and visual shape-rule eliminations.',
    accent: 'teal',
    controlsHint: 'Tap answer or press 1–4 · Esc Pause · M Mute',
  },
  {
    id: 'odd-one-out',
    title: 'Odd One Out Matrix',
    domain: 'Spatial Recognition',
    description: 'Spot the single tile with a subtle rotation, missing segment, or shade shift before time runs out.',
    accent: 'rose',
    controlsHint: 'Tap the odd tile · Esc Pause · M Mute',
  },
  {
    id: 'chimp-grid',
    title: 'Chimp Grid',
    domain: 'Photographic Memory',
    description: 'Memorize scattered numbers 1 to N; tapping 1 hides the rest behind glowing cards—recall them in ascending order.',
    accent: 'emerald',
    controlsHint: 'Tap 1 to hide, then recall 2–N · Esc Pause · M Mute',
  },
  {
    id: 'laser-bounce',
    title: 'Laser Bounce',
    domain: 'Spatial Logic & Reflex',
    description: 'Rotate 45° mirrors on a neon grid to bounce a live laser beam around dark walls and charge the Target Core.',
    accent: 'cyan',
    controlsHint: 'Tap mirrors to rotate 90° · Esc Pause · M Mute',
  },
];

export const ROUND_DURATION_SECONDS = 60;

export function getMultiplierForStreak(streak: number): number {
  if (streak >= 20) return 3.5;
  if (streak >= 16) return 3.0;
  if (streak >= 12) return 2.5;
  if (streak >= 8) return 2.0;
  if (streak >= 4) return 1.5;
  return 1.0;
}
