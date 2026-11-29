import { GameId, Language } from '../types/game';
import { CognitiveDomainId, CognitiveRank } from './analytics';

export interface LocalizedGameCopy {
  title: string;
  domain: string;
  description: string;
  controlsHint: string;
  howToPlay: [string, string];
}

const GAME_COPY: Record<GameId, Record<Language, LocalizedGameCopy>> = {
  'pattern-matrix': {
    en: {
      title: 'Pattern Matrix',
      domain: 'Visual Memory',
      description:
        'Memorize luminous tile constellations and reconstruct them from recall as grids scale infinitely.',
      controlsHint: 'Tap remembered tiles · Esc Pause · M Mute',
      howToPlay: [
        'Watch the glowing tiles light up on the grid for a brief moment, then tap the exact same squares from memory once they fade.',
        'Every flawless recall grows your streak multiplier and unlocks infinitely larger grids, while a wrong tap resets your streak.',
      ],
    },
    bn: {
      title: 'প্যাটার্ন ম্যাট্রিক্স',
      domain: 'ভিজ্যুয়াল মেমোরি',
      description:
        'উজ্জ্বল টাইলগুলোর অবস্থান মনে রাখুন এবং নিভে যাওয়ার পর স্মৃতি থেকে হুবহু সেই ঘরগুলোতে ট্যাপ করুন।',
      controlsHint: 'মনে রাখা ঘরে ট্যাপ করুন · Esc বিরতি · M মিউট',
      howToPlay: [
        'গ্রিডে কিছুক্ষণের জন্য জ্বলে ওঠা উজ্জ্বল টাইলগুলোর অবস্থান ভালো করে দেখুন, তারপর নিভে গেলে স্মৃতি থেকে ঠিক সেই ঘরগুলোতে ট্যাপ করুন।',
        'প্রতিটি নির্ভুল উত্তরে আপনার ধারাবাহিকতা ও গুণিতক বাড়ে এবং অসীম বড় গ্রিড খুলে যায়; ভুল ট্যাপে ধারাবাহিকতা রিসেট হয়।',
      ],
    },
  },
  'stroop-reflex': {
    en: {
      title: 'Stroop Reflex',
      domain: 'Focus & Impulse Control',
      description:
        'Override reading habits by tapping the ink color instead of the written word under rising pressure.',
      controlsHint: 'Tap color or press 1–6 · Esc Pause · M Mute',
      howToPlay: [
        'Ignore the spelled-out color word and tap the button that matches the actual INK color the word is painted in.',
        'Fast, accurate taps build your streak multiplier up to 3.5× and introduce trickier color sets as your level climbs.',
      ],
    },
    bn: {
      title: 'স্ট্রুপ রিফ্লেক্স',
      domain: 'ফোকাস ও নিয়ন্ত্রণ',
      description:
        'লেখা শব্দের অর্থ এড়িয়ে শব্দটি যে রঙের কালিতে লেখা হয়েছে, দ্রুত সেই রঙের বাটনে ট্যাপ করুন।',
      controlsHint: 'রঙ বাছুন বা ১–৬ চাপুন · Esc বিরতি · M মিউট',
      howToPlay: [
        'শব্দটিতে কী লেখা আছে তা না দেখে, শব্দটি ঠিক যে কালির রঙে লেখা আছে সেই রঙের বাটনে ট্যাপ করুন।',
        'দ্রুত ও সঠিক উত্তরে ৩.৫× পর্যন্ত ধারাবাহিক গুণিতক বাড়ে এবং লেভেল বাড়ার সাথে আরও নতুন রঙ যুক্ত হয়।',
      ],
    },
  },
  'quick-math': {
    en: {
      title: 'Quick Math Sprint',
      domain: 'Mental Arithmetic',
      description:
        'Solve rapid-fire equations from core arithmetic to multi-step algebra with infinite scaling.',
      controlsHint: 'Tap answer or press 1–4 · Esc Pause · M Mute',
      howToPlay: [
        'Solve each equation in your head and tap the right choice from the four options before your momentum cools.',
        'Consecutive correct answers multiply your score and scale infinitely from basic math into multi-step algebra.',
      ],
    },
    bn: {
      title: 'কুইক ম্যাথ স্প্রিন্ট',
      domain: 'দ্রুত গণিত',
      description:
        'সহজ যোগ-বিয়োগ থেকে শুরু করে জটিল ধাপের গাণিতিক সমীকরণ যত দ্রুত সম্ভব সমাধান করুন।',
      controlsHint: 'উত্তর বাছুন বা ১–৪ চাপুন · Esc বিরতি · M মিউট',
      howToPlay: [
        'প্রতিটি সমীকরণ মনে মনে হিসাব করে চারটি বিকল্পের মধ্য থেকে সঠিক উত্তরটি দ্রুত নির্বাচন করুন।',
        'টানা সঠিক উত্তরে আপনার স্কোর গুণিতক বাড়ে এবং লেভেলের সাথে গণিত অসীমভাবে আরও কঠিন হতে থাকে।',
      ],
    },
  },
  'sequence-trail': {
    en: {
      title: 'Sequence Trail',
      domain: 'Working Memory & Speed',
      description:
        'Trace scattered numbers, letters, alternating chains, and skip-sequences as fast as possible.',
      controlsHint: 'Tap nodes in sequence · Esc Pause · M Mute',
      howToPlay: [
        'Scan the scattered nodes and tap them in strict order (1 → 2 → 3…, A → B → C…, or alternating sequences at higher levels).',
        'Clearing a full trail awards a completion bonus, raises your level infinitely, and keeps your streak multiplier climbing.',
      ],
    },
    bn: {
      title: 'সিকোয়েন্স ট্রেইল',
      domain: 'কাজের স্মৃতি ও গতি',
      description:
        'ছড়িয়ে থাকা সংখ্যা, বর্ণ, পর্যায়ক্রমিক ধারা ও ধাপ-সংখ্যা সঠিক ক্রমে যত দ্রুত সম্ভব ট্যাপ করুন।',
      controlsHint: 'সঠিক ক্রমে নোড ট্যাপ করুন · Esc বিরতি · M মিউট',
      howToPlay: [
        'ছড়িয়ে থাকা নোডগুলো খুঁজে বের করে সঠিক ক্রমে (1 → 2 → 3…, A → B → C…, বা উচ্চ লেভেলে পর্যায়ক্রমে) ট্যাপ করুন।',
        'সম্পূর্ণ ধারা শেষ করলে বোনাস স্কোর ও অসীম নতুন লেভেল আনলক হয় এবং ধারাবাহিকতা বাড়তে থাকে।',
      ],
    },
  },
  'dual-n-back': {
    en: {
      title: 'Dual N-Back Lite',
      domain: 'Working Memory',
      description:
        'Track a moving luminous tile on a 3×3 grid and tap Match whenever its position repeats N steps back.',
      controlsHint: 'Tap Match or press Space · Esc Pause · M Mute',
      howToPlay: [
        'A single tile flashes on the 3×3 grid every beat—tap MATCH whenever the current tile lands in the exact same spot as 2 steps ago (or N steps back at higher levels).',
        'Hit true matches for big streak bonuses, and avoid tapping on non-matches to protect your accuracy and multiplier.',
      ],
    },
    bn: {
      title: 'ডুয়াল এন-ব্যাক লাইট',
      domain: 'ওয়ার্কিং মেমোরি',
      description:
        '৩×৩ গ্রিডে আলোকিত টাইলটির গতিবিধি লক্ষ্য করুন এবং N ধাপ আগের অবস্থানের সাথে মিলে গেলে ট্যাপ করুন।',
      controlsHint: 'মিল আছে চাপুন বা Space · Esc বিরতি · M মিউট',
      howToPlay: [
        '৩×৩ গ্রিডে প্রতি ধাপে একটি করে টাইল জ্বলে উঠবে—বর্তমান টাইলটি ২ ধাপ আগের (বা উচ্চ লেভেলে N ধাপ আগের) অবস্থানের সাথে মিলে গেলে "মিল আছে" বাটনে ট্যাপ করুন।',
        'সঠিক মিলে বড় ধারাবাহিক বোনাস পাবেন, আর অমিল থাকা অবস্থায় ট্যাপ এড়িয়ে নির্ভুলতা ও গুণিতক ধরে রাখুন।',
      ],
    },
  },
  'logic-deductor': {
    en: {
      title: 'Logic Deductor',
      domain: 'Critical Thinking',
      description:
        'Crack rapid-fire deductive chains, syllogisms, and visual shape-rule eliminations.',
      controlsHint: 'Tap answer or press 1–4 · Esc Pause · M Mute',
      howToPlay: [
        'Read the short logical clues or inspect the visual shape rules, then eliminate invalid options to pick the only true conclusion.',
        'Speed and precision raise your streak multiplier and unlock deeper deductive chains as your level rises infinitely.',
      ],
    },
    bn: {
      title: 'লজিক ডিডাক্টর',
      domain: 'যুক্তি ও বিশ্লেষণ',
      description:
        'দ্রুতগতির যুক্তির ধারা, অনুমান ও জ্যামিতিক আকারের নিয়ম বিশ্লেষণ করে একমাত্র সঠিক সিদ্ধান্ত খুঁজুন।',
      controlsHint: 'উত্তর বাছুন বা ১–৪ চাপুন · Esc বিরতি · M মিউট',
      howToPlay: [
        'ছোট যুক্তির সূত্রগুলো পড়ুন বা জ্যামিতিক নিয়ম দেখুন, ভুল বিকল্প বাদ দিয়ে একমাত্র সঠিক উত্তরটি বেছে নিন।',
        'দ্রুত ও নির্ভুল উত্তরে ধারাবাহিক গুণিতক বাড়ে এবং লেভেল বাড়ার সাথে আরও গভীর যুক্তির ধাঁধা আসে।',
      ],
    },
  },
  'odd-one-out': {
    en: {
      title: 'Odd One Out Matrix',
      domain: 'Spatial Recognition',
      description:
        'Spot the single tile with a subtle rotation, missing segment, or shade shift before time runs out.',
      controlsHint: 'Tap the odd tile · Esc Pause · M Mute',
      howToPlay: [
        'Scan the matrix of geometric tiles to find the single shape with a subtle rotation, missing stroke, or color shade difference, then tap it quickly.',
        'Each correct find boosts your streak multiplier and expands the matrix with finer visual differences at infinite levels.',
      ],
    },
    bn: {
      title: 'ভিন্নটি খুঁজুন',
      domain: 'স্থানিক ও প্যাটার্ন চেনা',
      description:
        'জ্যামিতিক আকৃতির গ্রিডের ভেতর সূক্ষ্ম ঘূর্ণন, বাদ পড়া রেখা বা রঙের পার্থক্য থাকা একমাত্র ভিন্ন টাইলটি খুঁজুন।',
      controlsHint: 'ভিন্ন টাইলটিতে ট্যাপ করুন · Esc বিরতি · M মিউট',
      howToPlay: [
        'জ্যামিতিক টাইলের ম্যাট্রিক্স দ্রুত পর্যবেক্ষণ করে সূক্ষ্ম ঘূর্ণন, বাদ পড়া রেখা বা রঙের পার্থক্য থাকা একমাত্র ভিন্ন টাইলটিতে ট্যাপ করুন।',
        'প্রতিটি সঠিক খোঁজে আপনার ধারাবাহিক গুণিতক বাড়ে এবং অসীম লেভেলে আরও সূক্ষ্ম পার্থক্যসহ বড় ম্যাট্রিক্স আসে।',
      ],
    },
  },
  'chimp-grid': {
    en: {
      title: 'Chimp Grid',
      domain: 'Photographic Memory',
      description:
        'Memorize numbers 1 to N on the grid; tapping 1 hides the rest behind glowing cards—recall them in ascending order.',
      controlsHint: 'Tap 1 to hide, then recall 2–N · Esc Pause · M Mute',
      howToPlay: [
        'Snapshot the positions of numbers 1 to N during the 3-second peek—tapping 1 immediately hides all remaining numbers behind glowing cards and awards a speed bonus.',
        'Tap the hidden cards in exact ascending order (2, 3, 4…) to climb infinite levels, while wrong taps reveal the missed tile and cost a life.',
      ],
    },
    bn: {
      title: 'চিম্প গ্রিড',
      domain: 'ফটোগ্রাফিক মেমোরি',
      description:
        'গ্রিডে ১ থেকে N পর্যন্ত সংখ্যার অবস্থান মনে রাখুন; ১ ট্যাপ করলেই বাকিগুলো উজ্জ্বল কার্ডে ঢেকে যাবে—সঠিক ক্রমে ট্যাপ করুন।',
      controlsHint: '১ ট্যাপ করে ঢাকুন, এরপর ২–N ট্যাপ করুন · Esc বিরতি · M মিউট',
      howToPlay: [
        '৩ সেকেন্ডের মধ্যে গ্রিডের ১ থেকে N পর্যন্ত সংখ্যার অবস্থান চোখে গেঁথে নিন—১ ট্যাপ করা মাত্র বাকি সব সংখ্যা উজ্জ্বল কার্ডে ঢেকে যাবে এবং দ্রুত শুরু বোনাস পাবেন।',
        'স্মৃতি থেকে ২, ৩, ৪… সঠিক ক্রমে কার্ডগুলোতে ট্যাপ করে অসীম লেভেলে উঠুন; ভুল ট্যাপ করলে সঠিক ঘরটি দেখাবে ও একটি লাইফ কমে যাবে।',
      ],
    },
  },
  'laser-bounce': {
    en: {
      title: 'Laser Bounce',
      domain: 'Spatial Logic & Reflex',
      description:
        'Rotate 45° mirrors on a neon grid to bounce a live laser beam around dark walls and charge the Target Core.',
      controlsHint: 'Tap mirrors to rotate 90° · Esc Pause · M Mute',
      howToPlay: [
        'Tap any 45° mirror tile (/ or \\) to rotate it 90° and redirect the live neon laser beam around dark blocker walls toward the glowing Target Core.',
        'Completing the circuit triggers a charge-up burst, awards move and speed bonuses, and scales infinitely from 5×5 to 7×7 grids.',
      ],
    },
    bn: {
      title: 'লেজার বাউন্স',
      domain: 'স্পেশাল লজিক ও রিফ্লেক্স',
      description:
        'নিয়ন গ্রিডে ৪৫° আয়নাগুলো ঘুরিয়ে জীবন্ত লেজার রশ্মি দেয়াল এড়িয়ে টার্গেট কোরে পৌঁছে দিন।',
      controlsHint: 'আয়নায় ট্যাপ করে ৯০° ঘোরান · Esc বিরতি · M মিউট',
      howToPlay: [
        'যেকোনো ৪৫° আয়না (/ বা \\) ট্যাপ করে ৯০° ঘোরান এবং কালো দেয়াল এড়িয়ে জীবন্ত লেজার রশ্মিটিকে উজ্জ্বল টার্গেট কোরে নিয়ে যান।',
        'সার্কিট সম্পূর্ণ হলেই কোর চার্জ বিস্ফোরণ হবে, কম চালে ও দ্রুত সমাধানের বোনাস পাবেন এবং গ্রিড ৫×৫ থেকে অসীম ৭×৭ লেভেলে বড় হবে।',
      ],
    },
  },
};

export function getLocalizedGame(gameId: GameId, lang: Language): LocalizedGameCopy {
  return GAME_COPY[gameId][lang];
}

const RANK_TITLES_BN: Record<CognitiveRank['title'], string> = {
  Novice: 'নবিশ',
  Thinker: 'চিন্তাবিদ',
  Tactician: 'কৌশলী',
  Mastermind: 'মাস্টারমাইন্ড',
  Grandmaster: 'গ্র্যান্ডমাস্টার',
};

export function getLocalizedRankTitle(
  title: CognitiveRank['title'],
  lang: Language
): string {
  return lang === 'bn' ? RANK_TITLES_BN[title] : title;
}

export interface LocalizedDomainLabel {
  label: string;
  shortLabel: string;
  radarLine1: string;
  radarLine2: string;
}

const DOMAIN_LABELS: Record<CognitiveDomainId, Record<Language, LocalizedDomainLabel>> = {
  memory: {
    en: {
      label: 'Memory',
      shortLabel: 'Memory',
      radarLine1: 'Memory',
      radarLine2: '',
    },
    bn: {
      label: 'স্মৃতিশক্তি',
      shortLabel: 'স্মৃতিশক্তি',
      radarLine1: 'স্মৃতিশক্তি',
      radarLine2: '',
    },
  },
  focus: {
    en: {
      label: 'Focus & Impulse Control',
      shortLabel: 'Focus',
      radarLine1: 'Focus',
      radarLine2: '',
    },
    bn: {
      label: 'ফোকাস ও নিয়ন্ত্রণ',
      shortLabel: 'ফোকাস',
      radarLine1: 'ফোকাস ও',
      radarLine2: 'নিয়ন্ত্রণ',
    },
  },
  speed: {
    en: {
      label: 'Speed & Processing',
      shortLabel: 'Speed',
      radarLine1: 'Speed',
      radarLine2: '',
    },
    bn: {
      label: 'গতি ও প্রক্রিয়াকরণ',
      shortLabel: 'গতি',
      radarLine1: 'গতি ও',
      radarLine2: 'প্রক্রিয়াকরণ',
    },
  },
  logic: {
    en: {
      label: 'Logic & Spatial Reasoning',
      shortLabel: 'Logic',
      radarLine1: 'Logic',
      radarLine2: '',
    },
    bn: {
      label: 'যুক্তি ও স্থানিক বুদ্ধি',
      shortLabel: 'যুক্তি',
      radarLine1: 'যুক্তি ও',
      radarLine2: 'স্থানিক',
    },
  },
};

export function getLocalizedDomain(
  id: CognitiveDomainId,
  lang: Language
): LocalizedDomainLabel {
  return DOMAIN_LABELS[id][lang];
}

export function formatLevel(level: number, lang: Language): string {
  return lang === 'bn' ? `লেভেল ${level}` : `Level ${level}`;
}

export function formatLevelShort(level: number, lang: Language): string {
  return lang === 'bn' ? `লেভেল ${level}` : `Lvl ${level}`;
}
