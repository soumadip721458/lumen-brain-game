import {
  AvatarFrameId,
  BattleRecordStats,
  CosmeticThemeId,
  GAME_LIST,
  Language,
  PlayerProfileState,
  StorageState,
} from '../types/game';
import { CognitiveRankTitle } from './analytics';

export interface GamingAvatarDef {
  id: string;
  nameEn: string;
  nameBn: string;
  accentHex: string;
  secondaryHex: string;
  bgHex: string;
  unlockLevel?: number;
}

export const GAMING_AVATARS: GamingAvatarDef[] = [
  {
    id: 'cyber-fox',
    nameEn: 'Cyber Fox',
    nameBn: 'সাইবার ফক্স',
    accentHex: '#22D3EE',
    secondaryHex: '#38BDF8',
    bgHex: '#0B1B2B',
  },
  {
    id: 'neon-owl',
    nameEn: 'Neon Owl',
    nameBn: 'নিয়ন আউল',
    accentHex: '#A78BFA',
    secondaryHex: '#C084FC',
    bgHex: '#18102B',
  },
  {
    id: 'laser-wolf',
    nameEn: 'Laser Wolf',
    nameBn: 'লেজার উলফ',
    accentHex: '#34D399',
    secondaryHex: '#2DD4BF',
    bgHex: '#0B231E',
  },
  {
    id: 'quantum-cat',
    nameEn: 'Quantum Cat',
    nameBn: 'কোয়ান্টাম ক্যাট',
    accentHex: '#F472B6',
    secondaryHex: '#FB7185',
    bgHex: '#271020',
  },
  {
    id: 'plasma-dragon',
    nameEn: 'Plasma Dragon',
    nameBn: 'প্লাজমা ড্রাগন',
    accentHex: '#FBBF24',
    secondaryHex: '#F97316',
    bgHex: '#261A0A',
  },
  {
    id: 'spark-bot',
    nameEn: 'Spark Bot',
    nameBn: 'স্পার্ক বট',
    accentHex: '#38BDF8',
    secondaryHex: '#818CF8',
    bgHex: '#0D192E',
  },
  {
    id: 'astro-knight',
    nameEn: 'Astro Knight',
    nameBn: 'অ্যাস্ট্রো নাইট',
    accentHex: '#2DD4BF',
    secondaryHex: '#22D3EE',
    bgHex: '#0B2124',
  },
  {
    id: 'prism-falcon',
    nameEn: 'Prism Falcon',
    nameBn: 'প্রিজম ফ্যালকন',
    accentHex: '#FB7185',
    secondaryHex: '#F43F5E',
    bgHex: '#280F17',
  },
  {
    id: 'pulse-tiger',
    nameEn: 'Pulse Tiger',
    nameBn: 'পালস টাইগার',
    accentHex: '#F59E0B',
    secondaryHex: '#FDE047',
    bgHex: '#241809',
  },
  {
    id: 'nova-phoenix',
    nameEn: 'Nova Phoenix',
    nameBn: 'নোভা ফিনিক্স',
    accentHex: '#FB923C',
    secondaryHex: '#F43F5E',
    bgHex: '#28130B',
  },
  {
    id: 'cipher-ghost',
    nameEn: 'Cipher Ghost',
    nameBn: 'সাইফার ঘোস্ট',
    accentHex: '#818CF8',
    secondaryHex: '#22D3EE',
    bgHex: '#13162D',
  },
  {
    id: 'apex-crown',
    nameEn: 'Apex Crown',
    nameBn: 'অ্যাপেক্স ক্রাউন',
    accentHex: '#FACC15',
    secondaryHex: '#34D399',
    bgHex: '#221C0A',
  },
  // Level 2 Bonus Unlockable Avatars
  {
    id: 'emerald-viper',
    nameEn: 'Emerald Viper',
    nameBn: 'এমারেল্ড ভাইপার',
    accentHex: '#10B981',
    secondaryHex: '#6EE7B7',
    bgHex: '#07241A',
    unlockLevel: 2,
  },
  {
    id: 'cyber-samurai',
    nameEn: 'Cyber Samurai',
    nameBn: 'সাইবার সামুরাই',
    accentHex: '#34D399',
    secondaryHex: '#22D3EE',
    bgHex: '#091F21',
    unlockLevel: 2,
  },
];

export interface PlayerTitleDef {
  id: string;
  labelEn: string;
  labelBn: string;
  accentClass: string;
  unlockLevel?: number;
}

export const PLAYER_TITLES: PlayerTitleDef[] = [
  { id: 'auto', labelEn: 'Auto Rank Title', labelBn: 'স্বয়ংক্রিয় র‍্যাঙ্ক', accentClass: 'text-cyan-300', unlockLevel: 1 },
  { id: 'novice-title', labelEn: 'Novice', labelBn: 'নবিশ', accentClass: 'text-slate-300', unlockLevel: 1 },
  { id: 'speed-demon', labelEn: 'Speed Demon', labelBn: 'স্পিড ডেমন', accentClass: 'text-amber-300', unlockLevel: 3 },
  { id: 'mind-tactician', labelEn: 'Mind Tactician', labelBn: 'মাইন্ড ট্যাকটিশিয়ান', accentClass: 'text-emerald-300', unlockLevel: 8 },
  { id: 'lumen-grandmaster', labelEn: 'Lumen Grandmaster', labelBn: 'লুমেন গ্র্যান্ডমাস্টার', accentClass: 'text-violet-300', unlockLevel: 10 },
  { id: 'memory-ace', labelEn: 'Memory Architect', labelBn: 'স্মৃতি স্থপতি', accentClass: 'text-cyan-300', unlockLevel: 1 },
  { id: 'logic-titan', labelEn: 'Logic Titan', labelBn: 'লজিক টাইটান', accentClass: 'text-violet-300', unlockLevel: 1 },
  { id: 'arena-duelist', labelEn: '1v1 Arena Duelist', labelBn: '১ বনাম ১ যোদ্ধা', accentClass: 'text-rose-300', unlockLevel: 1 },
  { id: 'math-savant', labelEn: 'Math Prodigy', labelBn: 'গণিত প্রতিভা', accentClass: 'text-emerald-300', unlockLevel: 1 },
  { id: 'laser-sniper', labelEn: 'Laser Tactician', labelBn: 'লেজার কৌশলী', accentClass: 'text-sky-300', unlockLevel: 1 },
  { id: 'night-owl', labelEn: 'Midnight Mind', labelBn: 'রাতের চিন্তাবিদ', accentClass: 'text-indigo-300', unlockLevel: 1 },
];

export interface CosmeticThemeDef {
  id: CosmeticThemeId;
  unlockLevel: number;
  nameEn: string;
  nameBn: string;
  accentHex: string;
  secondaryHex: string;
  glowRgba: string;
}

export const COSMETIC_THEMES: CosmeticThemeDef[] = [
  {
    id: 'classic-cyan',
    unlockLevel: 1,
    nameEn: 'Classic Cyan',
    nameBn: 'ক্লাসিক সায়ান',
    accentHex: '#22D3EE',
    secondaryHex: '#38BDF8',
    glowRgba: 'rgba(34, 211, 238, 0.16)',
  },
  {
    id: 'cyber-emerald',
    unlockLevel: 2,
    nameEn: 'Cyber Emerald',
    nameBn: 'সাইবার এমারেল্ড',
    accentHex: '#10B981',
    secondaryHex: '#34D399',
    glowRgba: 'rgba(16, 185, 129, 0.18)',
  },
  {
    id: 'crimson-matrix',
    unlockLevel: 5,
    nameEn: 'Crimson Matrix',
    nameBn: 'ক্রিমসন ম্যাট্রিক্স',
    accentHex: '#F43F5E',
    secondaryHex: '#FB7185',
    glowRgba: 'rgba(244, 63, 94, 0.18)',
  },
  {
    id: 'royal-void',
    unlockLevel: 10,
    nameEn: 'Royal Void Purple',
    nameBn: 'রয়্যাল ভয়েড পার্পল',
    accentHex: '#A855F7',
    secondaryHex: '#C084FC',
    glowRgba: 'rgba(168, 85, 247, 0.2)',
  },
];

export interface AvatarFrameDef {
  id: AvatarFrameId;
  unlockLevel: number;
  nameEn: string;
  nameBn: string;
  accentHex: string;
}

export const AVATAR_FRAMES: AvatarFrameDef[] = [
  {
    id: 'default',
    unlockLevel: 1,
    nameEn: 'Standard Neon Frame',
    nameBn: 'স্ট্যান্ডার্ড নিয়ন ফ্রেম',
    accentHex: '#22D3EE',
  },
  {
    id: 'glowing-gold',
    unlockLevel: 3,
    nameEn: 'Glowing Gold Frame',
    nameBn: 'গ্লোয়িং গোল্ড ফ্রেম',
    accentHex: '#FACC15',
  },
  {
    id: 'animated-plasma',
    unlockLevel: 8,
    nameEn: 'Animated Plasma Frame',
    nameBn: 'অ্যানিমেটেড প্লাজমা ফ্রেম',
    accentHex: '#38BDF8',
  },
  {
    id: 'grandmaster-crown',
    unlockLevel: 10,
    nameEn: 'Lumen Grandmaster Crown',
    nameBn: 'লুমেন গ্র্যান্ডমাস্টার ক্রাউন',
    accentHex: '#C084FC',
  },
];

export type RewardItemKind = 'theme' | 'frame' | 'title' | 'avatars' | 'toggle';

export interface UnlockableRewardItem {
  id: string;
  kind: RewardItemKind;
  unlockLevel: number;
  nameEn: string;
  nameBn: string;
  descEn: string;
  descBn: string;
  swatchHex: string;
  themeId?: CosmeticThemeId;
  frameId?: AvatarFrameId;
  titleId?: string;
  avatarIds?: string[];
}

export interface RewardMilestoneTier {
  level: number;
  headlineEn: string;
  headlineBn: string;
  rewards: UnlockableRewardItem[];
}

export const REWARD_MILESTONES: RewardMilestoneTier[] = [
  {
    level: 1,
    headlineEn: 'Classic Cyan Theme & Novice Title',
    headlineBn: 'ক্লাসিক সায়ান থিম ও নবিশ টাইটেল',
    rewards: [
      {
        id: 'reward-theme-cyan',
        kind: 'theme',
        unlockLevel: 1,
        nameEn: 'Classic Cyan Theme',
        nameBn: 'ক্লাসিক সায়ান থিম',
        descEn: 'Signature electric cyan Lumen arena glow',
        descBn: 'লুমেনের মূল সায়ান নিয়ন থিম',
        swatchHex: '#22D3EE',
        themeId: 'classic-cyan',
      },
      {
        id: 'reward-title-novice',
        kind: 'title',
        unlockLevel: 1,
        nameEn: '"Novice" Title',
        nameBn: '"নবিশ" টাইটেল',
        descEn: 'Starter cognitive challenger badge',
        descBn: 'প্রাথমিক ব্রেইন চ্যালেঞ্জার ব্যাজ',
        swatchHex: '#94A3B8',
        titleId: 'novice-title',
      },
    ],
  },
  {
    level: 2,
    headlineEn: 'Cyber Emerald Theme & 2 Extra Avatars',
    headlineBn: 'সাইবার এমারেল্ড থিম ও ২টি নতুন অ্যাভাটার',
    rewards: [
      {
        id: 'reward-theme-emerald',
        kind: 'theme',
        unlockLevel: 2,
        nameEn: '"Cyber Emerald" Neon Theme',
        nameBn: '"সাইবার এমারেল্ড" নিয়ন থিম',
        descEn: 'Vibrant cyber-emerald neural accent theme',
        descBn: 'উজ্জ্বল সাইবার-এমারেল্ড নিয়ন থিম',
        swatchHex: '#10B981',
        themeId: 'cyber-emerald',
      },
      {
        id: 'reward-avatars-lv2',
        kind: 'avatars',
        unlockLevel: 2,
        nameEn: '2 Extra Neon Avatars',
        nameBn: '২টি এক্সট্রা নিয়ন অ্যাভাটার',
        descEn: 'Unlocks Emerald Viper & Cyber Samurai',
        descBn: 'এমারেল্ড ভাইপার ও সাইবার সামুরাই আনলক করে',
        swatchHex: '#34D399',
        avatarIds: ['emerald-viper', 'cyber-samurai'],
      },
    ],
  },
  {
    level: 3,
    headlineEn: 'Glowing Gold Frame & Speed Demon Title',
    headlineBn: 'গ্লোয়িং গোল্ড ফ্রেম ও স্পিড ডেমন টাইটেল',
    rewards: [
      {
        id: 'reward-frame-gold',
        kind: 'frame',
        unlockLevel: 3,
        nameEn: 'Glowing Gold Avatar Frame',
        nameBn: 'গ্লোয়িং গোল্ড অ্যাভাটার ফ্রেম',
        descEn: 'Radiant gilded halo around your avatar',
        descBn: 'অ্যাভাটারের চারপাশে সোনালি আলোকিত ফ্রেম',
        swatchHex: '#FACC15',
        frameId: 'glowing-gold',
      },
      {
        id: 'reward-title-speed',
        kind: 'title',
        unlockLevel: 3,
        nameEn: '"Speed Demon" Title',
        nameBn: '"স্পিড ডেমন" টাইটেল',
        descEn: 'Display your lightning reflex rank in 1v1',
        descBn: '১ বনাম ১ অ্যারেনায় দ্রুতগতির ব্যাজ দেখান',
        swatchHex: '#FBBF24',
        titleId: 'speed-demon',
      },
    ],
  },
  {
    level: 5,
    headlineEn: 'Crimson Matrix Theme & Hardcore Toggle',
    headlineBn: 'ক্রিমসন ম্যাট্রিক্স ও হার্ডকোর সাডেন-ডেথ',
    rewards: [
      {
        id: 'reward-theme-crimson',
        kind: 'theme',
        unlockLevel: 5,
        nameEn: '"Crimson Matrix" Theme',
        nameBn: '"ক্রিমসন ম্যাট্রিক্স" থিম',
        descEn: 'High-intensity crimson matrix neon styling',
        descBn: 'তীব্র লাল ক্রিমসন ম্যাট্রিক্স নিয়ন লুক',
        swatchHex: '#F43F5E',
        themeId: 'crimson-matrix',
      },
      {
        id: 'reward-toggle-hardcore',
        kind: 'toggle',
        unlockLevel: 5,
        nameEn: 'Hardcore Sudden-Death Mode',
        nameBn: 'হার্ডকোর সাডেন-ডেথ মোড',
        descEn: '1 mistake ends solo drills · +25% bonus score',
        descBn: 'সোলো গেমে ১ ভুলেই রাউন্ড শেষ · +২৫% বোনাস স্কোর',
        swatchHex: '#FB7185',
      },
    ],
  },
  {
    level: 8,
    headlineEn: 'Animated Plasma Frame & Mind Tactician',
    headlineBn: 'অ্যানিমেটেড প্লাজমা ফ্রেম ও মাইন্ড ট্যাকটিশিয়ান',
    rewards: [
      {
        id: 'reward-frame-plasma',
        kind: 'frame',
        unlockLevel: 8,
        nameEn: 'Animated Plasma Avatar Frame',
        nameBn: 'অ্যানিমেটেড প্লাজমা অ্যাভাটার ফ্রেম',
        descEn: 'Orbiting cyber-plasma neon energy ring',
        descBn: 'ঘূর্ণায়মান প্লাজমা নিয়ন এনার্জি ফ্রেম',
        swatchHex: '#38BDF8',
        frameId: 'animated-plasma',
      },
      {
        id: 'reward-title-tactician',
        kind: 'title',
        unlockLevel: 8,
        nameEn: '"Mind Tactician" Title',
        nameBn: '"মাইন্ড ট্যাকটিশিয়ান" টাইটেল',
        descEn: 'Elite strategic badge for veteran players',
        descBn: 'দক্ষ কৌশলী খেলোয়াড়দের অভিজাত ব্যাজ',
        swatchHex: '#34D399',
        titleId: 'mind-tactician',
      },
    ],
  },
  {
    level: 10,
    headlineEn: 'Royal Void Purple & Grandmaster Crown',
    headlineBn: 'রয়্যাল ভয়েড পার্পল ও গ্র্যান্ডমাস্টার ক্রাউন',
    rewards: [
      {
        id: 'reward-theme-void',
        kind: 'theme',
        unlockLevel: 10,
        nameEn: '"Royal Void Purple" Theme',
        nameBn: '"রয়্যাল ভয়েড পার্পল" থিম',
        descEn: 'Regal deep-void ultraviolet arena theme',
        descBn: 'রাজকীয় বেগুনি আল্ট্রাভায়োলেট থিম',
        swatchHex: '#A855F7',
        themeId: 'royal-void',
      },
      {
        id: 'reward-frame-crown',
        kind: 'frame',
        unlockLevel: 10,
        nameEn: '"Lumen Grandmaster" Crown Badge',
        nameBn: '"লুমেন গ্র্যান্ডমাস্টার" ক্রাউন ব্যাজ',
        descEn: 'Prestigious crown crest & Grandmaster title',
        descBn: 'মর্যাদাপূর্ণ ক্রাউন ফ্রেম ও গ্র্যান্ডমাস্টার টাইটেল',
        swatchHex: '#C084FC',
        frameId: 'grandmaster-crown',
        titleId: 'lumen-grandmaster',
      },
    ],
  },
];

export function getNextUnlockMilestone(currentLevel: number): RewardMilestoneTier | null {
  return REWARD_MILESTONES.find((m) => m.level > currentLevel) ?? null;
}

export function getNewlyUnlockedRewards(
  previousLevel: number,
  nextLevel: number
): UnlockableRewardItem[] {
  if (nextLevel <= previousLevel) return [];
  const items: UnlockableRewardItem[] = [];
  for (const tier of REWARD_MILESTONES) {
    if (tier.level > previousLevel && tier.level <= nextLevel) {
      items.push(...tier.rewards);
    }
  }
  return items;
}

export function getCosmeticThemeDef(themeId?: CosmeticThemeId | string | null): CosmeticThemeDef {
  return COSMETIC_THEMES.find((t) => t.id === themeId) ?? COSMETIC_THEMES[0];
}

export function generateGuestTag(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `Guest_${digits}`;
}

export function pickRandomAvatarId(): string {
  const starterPool = GAMING_AVATARS.filter((a) => !a.unlockLevel || a.unlockLevel <= 1);
  return starterPool[Math.floor(Math.random() * starterPool.length)].id;
}

export function getAvatarDef(avatarId?: string | null): GamingAvatarDef {
  return GAMING_AVATARS.find((a) => a.id === avatarId) ?? GAMING_AVATARS[0];
}

export function createDefaultProfile(): PlayerProfileState {
  const guestId = generateGuestTag();
  return {
    guestId,
    avatarId: pickRandomAvatarId(),
    photoUrl: null,
    selectedTitleId: 'auto',
    equippedThemeId: 'classic-cyan',
    equippedFrameId: 'default',
    hardcoreSuddenDeath: false,
    lastCelebratedLevel: 1,
    provider: 'guest',
    xp: 0,
  };
}

export function createEmptyBattleRecord(): BattleRecordStats {
  return {
    wins: 0,
    losses: 0,
    draws: 0,
    currentWinStreak: 0,
    bestWinStreak: 0,
  };
}

export interface PlayerLevelInfo {
  level: number;
  totalXp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  levelProgressPct: number;
  rankTitle: CognitiveRankTitle;
  rankLabelEn: string;
  rankLabelBn: string;
  rankAccentHex: string;
  rankAccentClass: string;
  nextRankTitle: CognitiveRankTitle | null;
  nextRankLevel: number | null;
}

const LEVEL_RANK_BANDS: Array<{
  title: CognitiveRankTitle;
  labelEn: string;
  labelBn: string;
  minLevel: number;
  accentHex: string;
  accentClass: string;
}> = [
  { title: 'Novice', labelEn: 'Novice', labelBn: 'নবিশ', minLevel: 1, accentHex: '#94A3B8', accentClass: 'text-slate-300' },
  { title: 'Thinker', labelEn: 'Thinker', labelBn: 'চিন্তাবিদ', minLevel: 3, accentHex: '#22D3EE', accentClass: 'text-cyan-300' },
  { title: 'Tactician', labelEn: 'Tactician', labelBn: 'কৌশলী', minLevel: 6, accentHex: '#34D399', accentClass: 'text-emerald-300' },
  { title: 'Mastermind', labelEn: 'Mastermind', labelBn: 'মাস্টারমাইন্ড', minLevel: 10, accentHex: '#FBBF24', accentClass: 'text-amber-300' },
  { title: 'Grandmaster', labelEn: 'Grandmaster', labelBn: 'গ্র্যান্ডমাস্টার', minLevel: 15, accentHex: '#A78BFA', accentClass: 'text-violet-300' },
];

export function xpRequiredForLevel(level: number): number {
  return 180 + Math.max(0, level - 1) * 70;
}

/**
 * Computes player RPG Level, XP bar progress, and Rank tier:
 * Novice -> Thinker -> Tactician -> Mastermind -> Grandmaster
 */
export function computePlayerLevelInfo(totalXp: number): PlayerLevelInfo {
  const safeXp = Math.max(0, Math.round(totalXp));
  let level = 1;
  let remaining = safeXp;

  while (remaining >= xpRequiredForLevel(level) && level < 99) {
    remaining -= xpRequiredForLevel(level);
    level += 1;
  }

  const xpForNextLevel = xpRequiredForLevel(level);
  const levelProgressPct = Math.max(
    0,
    Math.min(100, Math.round((remaining / xpForNextLevel) * 100))
  );

  let activeBandIdx = 0;
  for (let i = 0; i < LEVEL_RANK_BANDS.length; i++) {
    if (level >= LEVEL_RANK_BANDS[i].minLevel) {
      activeBandIdx = i;
    }
  }
  const band = LEVEL_RANK_BANDS[activeBandIdx];
  const nextBand = LEVEL_RANK_BANDS[activeBandIdx + 1] ?? null;

  return {
    level,
    totalXp: safeXp,
    xpIntoLevel: remaining,
    xpForNextLevel,
    levelProgressPct,
    rankTitle: band.title,
    rankLabelEn: band.labelEn,
    rankLabelBn: band.labelBn,
    rankAccentHex: band.accentHex,
    rankAccentClass: band.accentClass,
    nextRankTitle: nextBand ? nextBand.title : null,
    nextRankLevel: nextBand ? nextBand.minLevel : null,
  };
}

/**
 * Computes effective XP (ensuring existing players with completed rounds automatically
 * start with earned XP even before this update).
 */
export function getEffectivePlayerXp(state: StorageState): number {
  const storedXp = state.profile?.xp ?? 0;
  const soloRounds = GAME_LIST.reduce((sum, g) => sum + state.stats[g.id].gamesPlayed, 0);
  const battleCount =
    (state.battleRecord?.wins ?? 0) +
    (state.battleRecord?.losses ?? 0) +
    (state.battleRecord?.draws ?? 0);
  const minimumDerivedXp = soloRounds * 55 + battleCount * 80;
  return Math.max(storedXp, minimumDerivedXp);
}

export function getResolvedDisplayName(state: StorageState): string {
  const custom = state.playerName.trim();
  if (custom) return custom;
  return state.profile?.guestId || 'Guest_1024';
}

export function getResolvedPlayerTitle(
  selectedTitleId: string,
  levelInfo: PlayerLevelInfo,
  lang: Language
): { label: string; accentClass: string } {
  if (!selectedTitleId || selectedTitleId === 'auto') {
    return {
      label: lang === 'bn' ? levelInfo.rankLabelBn : levelInfo.rankLabelEn,
      accentClass: levelInfo.rankAccentClass,
    };
  }
  const found = PLAYER_TITLES.find((t) => t.id === selectedTitleId);
  if (!found) {
    return {
      label: lang === 'bn' ? levelInfo.rankLabelBn : levelInfo.rankLabelEn,
      accentClass: levelInfo.rankAccentClass,
    };
  }
  return {
    label: lang === 'bn' ? found.labelBn : found.labelEn,
    accentClass: found.accentClass,
  };
}

export function computeProfileOverviewStats(state: StorageState): {
  totalGamesPlayed: number;
  soloGamesPlayed: number;
  bestStreakOverall: number;
  battleWins: number;
  battleLosses: number;
  battleDraws: number;
  battleTotal: number;
  battleWinRate: number;
} {
  let soloGamesPlayed = 0;
  let bestStreakOverall = 0;
  for (const game of GAME_LIST) {
    const s = state.stats[game.id];
    soloGamesPlayed += s.gamesPlayed;
    if (s.bestStreak > bestStreakOverall) {
      bestStreakOverall = s.bestStreak;
    }
  }
  const br = state.battleRecord ?? createEmptyBattleRecord();
  const battleTotal = br.wins + br.losses + br.draws;
  const battleWinRate = battleTotal > 0 ? Math.round((br.wins / battleTotal) * 100) : 0;

  return {
    totalGamesPlayed: soloGamesPlayed + battleTotal,
    soloGamesPlayed,
    bestStreakOverall,
    battleWins: br.wins,
    battleLosses: br.losses,
    battleDraws: br.draws,
    battleTotal,
    battleWinRate,
  };
}

export function buildProfileShareText(
  state: StorageState,
  brainIndex: number,
  lang: Language
): string {
  const name = getResolvedDisplayName(state);
  const levelInfo = computePlayerLevelInfo(getEffectivePlayerXp(state));
  const stats = computeProfileOverviewStats(state);
  const rankName = lang === 'bn' ? levelInfo.rankLabelBn : levelInfo.rankLabelEn;
  const url =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';

  if (lang === 'bn') {
    return (
      `🧠 লুমেন প্লেয়ার কার্ড — ${name}\n` +
      `🏆 র‍্যাঙ্ক: ${rankName} (লেভেল ${levelInfo.level})\n` +
      `⚡ ব্রেইন ইনডেক্স: ${brainIndex} · মোট খেলা: ${stats.totalGamesPlayed}\n` +
      `🔥 সেরা স্ট্রিক: ${stats.bestStreakOverall} · ১ বনাম ১ জয়: ${stats.battleWins} (${stats.battleWinRate}%)\n` +
      `তুমি কি আমার স্কোর হারাতে পারবে? 👇\n${url}`
    );
  }

  return (
    `🧠 Lumen Player Card — ${name}\n` +
    `🏆 Rank: ${rankName} (Level ${levelInfo.level})\n` +
    `⚡ Brain Index: ${brainIndex} · Games Played: ${stats.totalGamesPlayed}\n` +
    `🔥 Best Streak: ${stats.bestStreakOverall} · 1v1 Record: ${stats.battleWins}W-${stats.battleLosses}L (${stats.battleWinRate}%)\n` +
    `Think you can beat my mind score? 👇\n${url}`
  );
}
