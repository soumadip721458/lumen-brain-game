import { GameId, StorageState } from '../types/game';

export type CognitiveDomainId = 'memory' | 'focus' | 'speed' | 'logic';

export interface DomainProgress {
  id: CognitiveDomainId;
  label: string;
  shortLabel: string;
  games: GameId[];
  gameTitles: string[];
  accentHex: string;
  accentTextClass: string;
  accentBarClass: string;
  /** Normalized 0-100 score for radar chart & progress bar */
  radarScore: number;
  /** Uncapped weighted power score contributing to the 0-1000+ Brain Index */
  rawPower: number;
  avgAccuracy: number;
  bestReactionMs: number | null;
  highestLevel: number;
  roundsPlayed: number;
}

export type CognitiveRankTitle =
  | 'Novice'
  | 'Thinker'
  | 'Tactician'
  | 'Mastermind'
  | 'Grandmaster';

export interface CognitiveRank {
  title: CognitiveRankTitle;
  minIndex: number;
  nextRankTitle: CognitiveRankTitle | null;
  nextRankThreshold: number | null;
  progressPct: number;
  accentHex: string;
  accentTextClass: string;
}

export interface CognitiveAnalytics {
  brainIndex: number; // 0 to 1000+ uncapped infinite scale
  rank: CognitiveRank;
  domains: DomainProgress[];
  totalRounds: number;
  activeDays: number;
  overallAccuracy: number;
  overallAvgReactionMs: number | null;
  highestLevelOverall: number;
}

const REACTION_BENCHMARKS: Record<GameId, number> = {
  'pattern-matrix': 560,
  'dual-n-back': 760,
  'stroop-reflex': 580,
  'sequence-trail': 520,
  'quick-math': 1150,
  'logic-deductor': 1600,
  'odd-one-out': 820,
  'chimp-grid': 620,
  'laser-bounce': 780,
};

const SCORE_BENCHMARKS: Record<GameId, number> = {
  'pattern-matrix': 2200,
  'dual-n-back': 2100,
  'stroop-reflex': 3400,
  'sequence-trail': 2800,
  'quick-math': 3200,
  'logic-deductor': 2600,
  'odd-one-out': 2900,
  'chimp-grid': 2400,
  'laser-bounce': 2500,
};

const DOMAIN_DEFS: Array<{
  id: CognitiveDomainId;
  label: string;
  shortLabel: string;
  games: GameId[];
  gameTitles: string[];
  accentHex: string;
  accentTextClass: string;
  accentBarClass: string;
}> = [
  {
    id: 'memory',
    label: 'Memory',
    shortLabel: 'Memory',
    games: ['pattern-matrix', 'dual-n-back', 'chimp-grid'],
    gameTitles: ['Pattern Matrix', 'Dual N-Back Lite', 'Chimp Grid'],
    accentHex: '#22D3EE',
    accentTextClass: 'text-cyan-300',
    accentBarClass: 'bg-cyan-400',
  },
  {
    id: 'focus',
    label: 'Focus & Impulse Control',
    shortLabel: 'Focus',
    games: ['stroop-reflex'],
    gameTitles: ['Stroop Reflex'],
    accentHex: '#34D399',
    accentTextClass: 'text-emerald-300',
    accentBarClass: 'bg-emerald-400',
  },
  {
    id: 'speed',
    label: 'Speed & Processing',
    shortLabel: 'Speed',
    games: ['sequence-trail', 'quick-math'],
    gameTitles: ['Sequence Trail', 'Quick Math Sprint'],
    accentHex: '#FBBF24',
    accentTextClass: 'text-amber-300',
    accentBarClass: 'bg-amber-400',
  },
  {
    id: 'logic',
    label: 'Logic & Spatial Reasoning',
    shortLabel: 'Logic',
    games: ['logic-deductor', 'odd-one-out', 'laser-bounce'],
    gameTitles: ['Logic Deductor', 'Odd One Out Matrix', 'Laser Bounce'],
    accentHex: '#A78BFA',
    accentTextClass: 'text-violet-300',
    accentBarClass: 'bg-violet-400',
  },
];

const RANK_TIERS: Array<{
  title: CognitiveRank['title'];
  minIndex: number;
  accentHex: string;
  accentTextClass: string;
}> = [
  { title: 'Novice', minIndex: 0, accentHex: '#94A3B8', accentTextClass: 'text-slate-300' },
  { title: 'Thinker', minIndex: 200, accentHex: '#22D3EE', accentTextClass: 'text-cyan-300' },
  { title: 'Tactician', minIndex: 450, accentHex: '#34D399', accentTextClass: 'text-emerald-300' },
  { title: 'Mastermind', minIndex: 700, accentHex: '#FBBF24', accentTextClass: 'text-amber-300' },
  { title: 'Grandmaster', minIndex: 950, accentHex: '#A78BFA', accentTextClass: 'text-violet-300' },
];

export function resolveCognitiveRank(brainIndex: number): CognitiveRank {
  let activeIdx = 0;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (brainIndex >= RANK_TIERS[i].minIndex) {
      activeIdx = i;
    }
  }
  const current = RANK_TIERS[activeIdx];
  const next = RANK_TIERS[activeIdx + 1] ?? null;

  const progressPct = next
    ? Math.max(
        0,
        Math.min(100, Math.round(((brainIndex - current.minIndex) / (next.minIndex - current.minIndex)) * 100))
      )
    : 100;

  return {
    title: current.title,
    minIndex: current.minIndex,
    nextRankTitle: next ? next.title : null,
    nextRankThreshold: next ? next.minIndex : null,
    progressPct,
    accentHex: current.accentHex,
    accentTextClass: current.accentTextClass,
  };
}

/**
 * Calculates a weighted per-game mastery score (0 to 250+ uncapped as infinite levels grow):
 *  - 25% Accuracy
 *  - 25% Reaction Speed
 *  - 30% Highest Infinite Level Reached + Score Efficiency (scales above 250 at high infinite levels)
 *  - 20% Consistency & Streak Depth
 */
function computeGameMastery(state: StorageState, gameId: GameId): number {
  const s = state.stats[gameId];
  if (s.gamesPlayed === 0) return 0;

  const recentForGame = state.recentRounds.filter((r) => r.gameId === gameId).slice(-8);
  const recentAcc =
    recentForGame.length > 0
      ? recentForGame.reduce((sum, r) => sum + r.accuracy, 0) / recentForGame.length
      : s.bestAccuracy;

  // 1. Accuracy (up to 62.5 pts)
  const blendedAccuracy = s.bestAccuracy * 0.45 + recentAcc * 0.55;
  const accuracyPts = (Math.max(0, Math.min(100, blendedAccuracy)) / 100) * 62.5;

  // 2. Reaction Speed (up to 65 pts)
  const targetMs = REACTION_BENCHMARKS[gameId];
  let speedPts = 20;
  if (s.bestReactionMs !== null && s.bestReactionMs > 0) {
    const ratio = targetMs / s.bestReactionMs;
    speedPts = Math.min(65, Math.max(12, ratio * 52));
  }

  // 3. Infinite Level & Score Scaling (75+ pts, uncapped above Level 8)
  const scoreRatio = Math.min(1.4, s.highScore / SCORE_BENCHMARKS[gameId]);
  const baseLevelPts = Math.min(48, (s.maxLevel - 1) * 6.5);
  const infiniteLevelBonus = Math.max(0, s.maxLevel - 8) * 5.5;
  const levelAndScorePts = baseLevelPts + scoreRatio * 34 + infiniteLevelBonus;

  // 4. Consistency & Streak (up to 48 pts)
  const volumePts = Math.min(28, Math.sqrt(s.gamesPlayed) * 11);
  const streakPts = Math.min(20, s.bestStreak * 1.15);

  return accuracyPts + speedPts + levelAndScorePts + volumePts + streakPts;
}

export function computeCognitiveAnalytics(state: StorageState): CognitiveAnalytics {
  const domains: DomainProgress[] = DOMAIN_DEFS.map((def) => {
    const gameMasteries = def.games.map((id) => computeGameMastery(state, id));
    const playedGames = def.games.filter((id) => state.stats[id].gamesPlayed > 0);

    // Weighted domain power: smooth monotonic coverage scaling for 1, 2, or 3+ games per domain
    let rawPower = 0;
    if (playedGames.length > 0) {
      const sum = gameMasteries.reduce((acc, v) => acc + v, 0);
      if (def.games.length === 1) {
        rawPower = sum;
      } else {
        const avgPlayed = sum / playedGames.length;
        const coverageRatio = playedGames.length / def.games.length;
        const coverageWeight =
          playedGames.length === def.games.length ? 1 : 0.44 + coverageRatio * 0.56;
        rawPower = avgPlayed * coverageWeight;
      }
    }

    const radarScore = Math.max(0, Math.min(100, Math.round((rawPower / 250) * 100)));

    const domainRounds = state.recentRounds.filter((r) => def.games.includes(r.gameId));
    const avgAccuracy =
      domainRounds.length > 0
        ? Math.round(domainRounds.reduce((s, r) => s + r.accuracy, 0) / domainRounds.length)
        : playedGames.length > 0
          ? Math.round(
              playedGames.reduce((s, id) => s + state.stats[id].bestAccuracy, 0) /
                playedGames.length
            )
          : 0;

    const reactions = playedGames
      .map((id) => state.stats[id].bestReactionMs)
      .filter((v): v is number => v !== null && v > 0);
    const bestReactionMs = reactions.length > 0 ? Math.min(...reactions) : null;

    const highestLevel = def.games.reduce(
      (max, id) => Math.max(max, state.stats[id].gamesPlayed > 0 ? state.stats[id].maxLevel : 0),
      0
    );
    const roundsPlayed = def.games.reduce((sum, id) => sum + state.stats[id].gamesPlayed, 0);

    return {
      id: def.id,
      label: def.label,
      shortLabel: def.shortLabel,
      games: def.games,
      gameTitles: def.gameTitles,
      accentHex: def.accentHex,
      accentTextClass: def.accentTextClass,
      accentBarClass: def.accentBarClass,
      radarScore,
      rawPower,
      avgAccuracy,
      bestReactionMs,
      highestLevel,
      roundsPlayed,
    };
  });

  const activeDays = Object.keys(state.dailyHistory).filter((d) => {
    const rec = state.dailyHistory[d];
    return rec && Object.keys(rec.domains).length > 0;
  }).length;

  const totalRounds = Object.values(state.stats).reduce((sum, s) => sum + s.gamesPlayed, 0);
  const consistencyBonus = Math.min(60, activeDays * 8);

  // Sum of 4 uncapped domain powers (each ~250 at strong mastery, higher at infinite levels) + consistency bonus
  const rawBrainIndex =
    domains.reduce((sum, d) => sum + d.rawPower, 0) + (totalRounds > 0 ? consistencyBonus : 0);
  const brainIndex = Math.round(rawBrainIndex);

  const overallAccuracy =
    state.recentRounds.length > 0
      ? Math.round(
          state.recentRounds.reduce((s, r) => s + r.accuracy, 0) / state.recentRounds.length
        )
      : (() => {
          const played = Object.values(state.stats).filter((s) => s.gamesPlayed > 0);
          return played.length > 0
            ? Math.round(played.reduce((s, g) => s + g.bestAccuracy, 0) / played.length)
            : 0;
        })();

  const validRecentReactions = state.recentRounds
    .map((r) => r.avgReactionMs)
    .filter((v) => v > 0);
  const overallAvgReactionMs =
    validRecentReactions.length > 0
      ? Math.round(
          validRecentReactions.reduce((s, v) => s + v, 0) / validRecentReactions.length
        )
      : null;

  const highestLevelOverall = Object.values(state.stats).reduce(
    (max, s) => Math.max(max, s.gamesPlayed > 0 ? s.maxLevel : 0),
    0
  );

  return {
    brainIndex,
    rank: resolveCognitiveRank(brainIndex),
    domains,
    totalRounds,
    activeDays,
    overallAccuracy,
    overallAvgReactionMs,
    highestLevelOverall,
  };
}
