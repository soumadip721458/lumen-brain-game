import React, { useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  Check,
  GraduationCap,
  HelpCircle,
  Play,
  ShieldCheck,
  Swords,
  Vibrate,
  VibrateOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import neuralBackdropUrl from '../assets/images/lumen_neural_backdrop_1795888928730.jpg';
import { useLanguage } from '../context/LanguageContext';
import {
  AccentTone,
  DailyRecord,
  ExamStats,
  GAME_LIST,
  GameId,
  GameStats,
  PlayerProfileState,
} from '../types/game';
import { CognitiveRank } from '../utils/analytics';
import { getLocalizedGame, getLocalizedRankTitle } from '../utils/i18n';
import { PlayerLevelInfo } from '../utils/profile';
import { GameGlyph, LumenHeroLockup } from './BrandMark';
import { LanguageToggle } from './LanguageToggle';
import { LegalPage } from './LegalModal';
import { PlayerAvatar } from './PlayerAvatar';

interface HomeDashboardProps {
  stats: Record<GameId, GameStats>;
  todayRecord: DailyRecord;
  brainIndex: number;
  rankTitle: CognitiveRank['title'];
  playerName: string;
  playerProfile: PlayerProfileState;
  playerLevelInfo: PlayerLevelInfo;
  examStats: ExamStats;
  muted: boolean;
  vibrationEnabled: boolean;
  onToggleMute: () => void;
  onToggleVibration: () => void;
  onStartGame: (gameId: GameId) => void;
  onOpenMindBattle: () => void;
  onOpenExamArena: () => void;
  onOpenChallenge: () => void;
  onOpenProfileModal: () => void;
  onOpenProfile: () => void;
  onOpenHelp: (gameId: GameId) => void;
  onOpenLegal: (page: LegalPage) => void;
}

const ACCENT_STYLES: Record<
  AccentTone,
  {
    hoverBorder: string;
    domainText: string;
    playText: string;
  }
> = {
  cyan: {
    hoverBorder: 'hover:border-cyan-400/50 focus-visible:outline-cyan-400',
    domainText: 'text-cyan-300',
    playText: 'group-hover:text-cyan-300',
  },
  emerald: {
    hoverBorder: 'hover:border-emerald-400/50 focus-visible:outline-emerald-400',
    domainText: 'text-emerald-300',
    playText: 'group-hover:text-emerald-300',
  },
  amber: {
    hoverBorder: 'hover:border-amber-400/50 focus-visible:outline-amber-400',
    domainText: 'text-amber-300',
    playText: 'group-hover:text-amber-300',
  },
  sky: {
    hoverBorder: 'hover:border-sky-400/50 focus-visible:outline-sky-400',
    domainText: 'text-sky-300',
    playText: 'group-hover:text-sky-300',
  },
  violet: {
    hoverBorder: 'hover:border-violet-400/50 focus-visible:outline-violet-400',
    domainText: 'text-violet-300',
    playText: 'group-hover:text-violet-300',
  },
  teal: {
    hoverBorder: 'hover:border-teal-400/50 focus-visible:outline-teal-400',
    domainText: 'text-teal-300',
    playText: 'group-hover:text-teal-300',
  },
  rose: {
    hoverBorder: 'hover:border-rose-400/50 focus-visible:outline-rose-400',
    domainText: 'text-rose-300',
    playText: 'group-hover:text-rose-300',
  },
};

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  stats,
  todayRecord,
  brainIndex,
  rankTitle,
  playerName,
  playerProfile,
  playerLevelInfo,
  examStats,
  muted,
  vibrationEnabled,
  onToggleMute,
  onToggleVibration,
  onStartGame,
  onOpenMindBattle,
  onOpenExamArena,
  onOpenChallenge,
  onOpenProfileModal,
  onOpenProfile,
  onOpenHelp,
  onOpenLegal,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [backdropFailed, setBackdropFailed] = useState(false);

  const completedTodayCount = GAME_LIST.filter((g) => Boolean(todayRecord.domains[g.id])).length;
  const recommendedGame =
    GAME_LIST.find((g) => !todayRecord.domains[g.id]) ?? GAME_LIST[0];
  const recommendedCopy = getLocalizedGame(recommendedGame.id, lang);
  const localizedRank = getLocalizedRankTitle(rankTitle, lang);
  const totalSessions = GAME_LIST.reduce((sum, g) => sum + stats[g.id].gamesPlayed, 0);

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-[#080C14]">
      {/* Atmospheric Key-Art Backdrop with Zero-Broken-Image fallback */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        {!backdropFailed ? (
          <img
            src={neuralBackdropUrl}
            alt=""
            draggable={false}
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="h-full w-full object-cover object-right-top opacity-45"
          />
        ) : (
          <div
            className="h-full w-full"
            style={{
              background:
                'radial-gradient(circle at 85% 15%, rgba(34,211,238,0.14), transparent 42%), radial-gradient(circle at 72% 38%, rgba(16,185,129,0.09), transparent 40%), #080C14',
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#080C14] via-[#080C14]/82 to-[#080C14]/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080C14] via-transparent to-[#080C14]/35" />
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            background:
              'radial-gradient(circle at 18% 12%, var(--lumen-theme-glow), transparent 46%)',
          }}
        />
      </div>

      {/* Native-Style Sticky Top App Bar with Android Safe-Area Top Support */}
      <header className="sticky top-0 z-30 w-full border-b border-slate-800/80 bg-[#080C14]/92 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-8 lg:px-10">
          <LumenHeroLockup />

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <LanguageToggle compact />

            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              aria-label={isBn ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}
              title={isBn ? 'গোপনীয়তা নীতি (অফলাইন)' : 'Privacy Policy (Offline)'}
              className="flex h-11 items-center gap-1.5 rounded-xl border border-slate-800/90 bg-[#0E1524]/90 px-2.5 text-xs font-semibold text-slate-300 transition-colors duration-150 hover:border-cyan-400/50 hover:text-cyan-200 whitespace-nowrap shrink-0 sm:px-3"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-300 shrink-0" />
              <span className="hidden sm:inline">
                {isBn ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              aria-label={isBn ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}
              title={isBn ? 'গোপনীয়তা নীতি (অফলাইন)' : 'Privacy Policy (Offline)'}
              className="flex h-11 items-center gap-1.5 rounded-xl border border-slate-800/90 bg-[#0E1524]/90 px-2.5 text-xs font-semibold text-slate-300 transition-colors duration-150 hover:border-cyan-400/50 hover:text-cyan-200 whitespace-nowrap shrink-0 sm:px-3"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-300 shrink-0" />
              <span className="hidden sm:inline">
                {isBn ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenProfile}
              aria-label={isBn ? 'বিশ্লেষণ দেখুন' : 'View Brain Analytics'}
              title={isBn ? 'সম্পূর্ণ ব্রেইন বিশ্লেষণ' : 'Brain Analytics'}
              className="hidden h-11 items-center gap-2 rounded-xl border border-slate-800/90 bg-[#0E1524]/90 px-3 text-xs font-semibold text-slate-300 transition-colors duration-150 hover:border-cyan-400/50 hover:text-cyan-200 whitespace-nowrap shrink-0 md:flex"
            >
              <BarChart3 className="h-4 w-4 text-cyan-300" />
              <span className="font-mono-tabular">
                {localizedRank} · {brainIndex}
              </span>
            </button>

            <div className="flex h-11 items-center rounded-xl border border-slate-800/90 bg-[#0E1524]/90 p-0.5 shrink-0">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={
                  muted
                    ? isBn
                      ? 'শব্দ চালু করুন'
                      : 'Unmute audio'
                    : isBn
                      ? 'শব্দ বন্ধ করুন'
                      : 'Mute audio'
                }
                title={
                  muted
                    ? isBn
                      ? 'শব্দ বন্ধ'
                      : 'Sound Off'
                    : isBn
                      ? 'শব্দ চালু'
                      : 'Sound On'
                }
                className="flex h-full min-w-[40px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium text-slate-300 transition-colors duration-150 hover:bg-slate-800/70 hover:text-white whitespace-nowrap"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-slate-500" />
                ) : (
                  <Volume2 className="h-4 w-4 text-cyan-300" />
                )}
              </button>

              <span className="h-5 w-px bg-slate-800" aria-hidden="true" />

              <button
                type="button"
                onClick={onToggleVibration}
                aria-label={
                  vibrationEnabled
                    ? isBn
                      ? 'ভাইব্রেশন বন্ধ করুন'
                      : 'Disable vibration'
                    : isBn
                      ? 'ভাইব্রেশন চালু করুন'
                      : 'Enable vibration'
                }
                title={
                  vibrationEnabled
                    ? isBn
                      ? 'ভাইব্রেশন চালু'
                      : 'Vibration On'
                    : isBn
                      ? 'ভাইব্রেশন বন্ধ'
                      : 'Vibration Off'
                }
                className="flex h-full min-w-[40px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium text-slate-300 transition-colors duration-150 hover:bg-slate-800/70 hover:text-white whitespace-nowrap"
              >
                {vibrationEnabled ? (
                  <Vibrate className="h-4 w-4 text-emerald-300" />
                ) : (
                  <VibrateOff className="h-4 w-4 text-slate-500" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenProfileModal}
              aria-label={isBn ? 'প্লেয়ার প্রোফাইল খুলুন' : 'Open Player Profile'}
              className="flex h-11 items-center gap-2 rounded-xl border border-cyan-400/40 bg-[#0E1524]/95 pr-2.5 pl-1.5 text-left transition-colors duration-150 hover:border-cyan-400/75 hover:bg-[#131E33] whitespace-nowrap shrink-0"
            >
              <PlayerAvatar
                avatarId={playerProfile.avatarId}
                photoUrl={playerProfile.photoUrl}
                frameId={playerProfile.equippedFrameId}
                name={playerName}
                provider={playerProfile.provider}
                size="xs"
                showProviderBadge
              />
              <div className="hidden min-w-0 leading-tight sm:block">
                <div className="max-w-[110px] truncate text-xs font-bold text-slate-100">
                  {playerName}
                </div>
                <div className="font-mono-tabular text-[10px] font-semibold text-cyan-300">
                  {isBn
                    ? `লেভেল ${playerLevelInfo.level} · ${playerLevelInfo.rankLabelBn}`
                    : `Lv ${playerLevelInfo.level} · ${playerLevelInfo.rankLabelEn}`}
                </div>
              </div>
            </button>
          </div>
        </div>
      </header>

      {/* Main Centered Scrollable Body (clears fixed NativeBottomNav + safe-area-inset-bottom) */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-5 pb-nav-safe sm:px-8 sm:pt-7 lg:px-10 lg:pt-8">
        {/* Hero Lockup + Daily Brain Score Summary */}
        <section className="mb-6 grid grid-cols-1 items-end gap-6 lg:mb-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="font-display max-w-2xl text-3xl font-bold tracking-tight text-slate-50 [text-wrap:balance] sm:text-4xl lg:text-5xl">
              {isBn
                ? 'স্মৃতি, মনোযোগ, যুক্তি ও দ্রুততা শানিত করুন।'
                : 'Train memory, focus, logic, and speed.'}
            </h1>
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-300/90 sm:text-base">
              {isBn
                ? 'অসীম লেভেল বৃদ্ধি, ধারাবাহিক গুণিতক এবং বন্ধুর সাথে সিডেড চ্যালেঞ্জসহ ৯টি ৬০-সেকেন্ডের ব্রেইন অনুশীলন।'
                : 'Nine 60-second drills with infinite difficulty progression, streak multipliers, and seeded friend battles.'}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onStartGame(recommendedGame.id)}
                className="flex min-h-12 items-center justify-center gap-2.5 rounded-xl bg-cyan-400 px-6 py-3 text-sm font-semibold text-slate-950 transition-transform duration-150 hover:bg-cyan-300 active:scale-[0.97] whitespace-nowrap shrink-0"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>
                  {isBn
                    ? `খেলা শুরু করুন · ${recommendedCopy.title}`
                    : `Start ${recommendedCopy.title}`}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenChallenge}
                className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-700/90 bg-[#0E1524]/90 px-5 py-3 text-sm font-semibold text-slate-100 transition-colors duration-150 hover:border-amber-400/60 hover:text-amber-200 whitespace-nowrap shrink-0"
              >
                <Swords className="h-4 w-4 text-amber-400" />
                <span>{isBn ? 'বন্ধুকে চ্যালেঞ্জ করুন' : 'Challenge a Friend'}</span>
              </button>
            </div>
          </div>

          {/* Quiet Unboxed Daily Brain Score Strip */}
          <div className="flex flex-wrap items-end justify-between gap-6 border-t border-slate-800/80 pt-4 lg:col-span-5 lg:justify-end lg:border-t-0 lg:pt-0">
            <div>
              <div className="text-xs text-slate-400">
                {isBn ? 'দৈনিক ব্রেইন স্কোর' : 'Daily Brain Score'}
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-mono-tabular text-4xl font-bold tracking-tight text-slate-50">
                  {todayRecord.brainScore}
                </span>
                <span className="font-mono-tabular text-sm text-slate-500">/ 1000</span>
              </div>
              <div className="mt-1 text-xs text-slate-400">
                {isBn
                  ? `আজ ${GAME_LIST.length}টির মধ্যে ${completedTodayCount}টি সম্পন্ন · মোট ${totalSessions} রাউন্ড`
                  : `${completedTodayCount} of ${GAME_LIST.length} drills today · ${totalSessions} ${
                      totalSessions === 1 ? 'round' : 'rounds'
                    } total`}
              </div>
            </div>
          </div>
        </section>

        {/* Prominent 1v1 Battle Arena Card */}
        <section className="mb-5">
          <div className="group relative overflow-hidden rounded-2xl border border-cyan-400/35 bg-gradient-to-r from-[#0F1B30] via-[#0E1524] to-[#161326] p-5 transition-all duration-150 hover:border-cyan-400/65 sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-cyan-400/45 bg-cyan-400/15 text-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.2)]">
                  <Swords className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-amber-300">
                    {isBn
                      ? 'রিয়েল-টাইম ৫-রাউন্ড হেড-টু-হেড'
                      : 'Real-Time 5-Round Head-to-Head'}
                  </p>
                  <h2 className="font-display mt-0.5 text-xl font-extrabold tracking-tight text-slate-50 sm:text-2xl">
                    {isBn ? '১ বনাম ১ মাইন্ড ব্যাটেল অ্যারেনা' : '1v1 Battle Arena'}
                  </h2>
                  <p className="mt-1 text-sm text-slate-300/90">
                    {isBn
                      ? 'কুইক অনলাইন ম্যাচ · ৪-সংখ্যার বন্ধু রুম কোড · অফলাইন AI (সহজ / মাঝারি / কঠিন)'
                      : 'Quick Online Match · 4-Digit Friend Room Code · Offline vs Computer AI'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenMindBattle}
                className="flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 transition-transform duration-150 hover:bg-amber-300 active:scale-[0.97] whitespace-nowrap"
              >
                <Swords className="h-4 w-4" />
                <span>{isBn ? '১ বনাম ১ খেলুন' : 'Enter 1v1 Arena'}</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Dedicated Competitive Exam Arena Section (SSC GD, Agniveer GD, KP, WBP) */}
        <section className="mb-6" aria-labelledby="competitive-exam-arena-title">
          <div className="group relative overflow-hidden rounded-2xl border border-emerald-400/45 bg-gradient-to-r from-[#0B1F26] via-[#0E1626] to-[#0D1E22] p-5 shadow-[0_0_32px_rgba(16,185,129,0.12)] transition-all duration-150 hover:border-emerald-300/75 hover:shadow-[0_0_38px_rgba(16,185,129,0.2)] sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-emerald-400/50 bg-emerald-400/15 text-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.25)]">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-emerald-300">
                    {isBn
                      ? 'প্রতিযোগিতামূলক পরীক্ষা · ১০০% অফলাইন ইংরেজি ও বাংলা মক টেস্ট'
                      : 'Competitive Exam Arena · 100% Offline English & বাংলা Mock Tests'}
                  </p>
                  <h2
                    id="competitive-exam-arena-title"
                    className="font-display mt-0.5 text-xl font-extrabold tracking-tight text-slate-50 [text-wrap:balance] sm:text-2xl"
                  >
                    {isBn
                      ? 'প্রতিযোগিতামূলক পরীক্ষার প্রস্তুতি (SSC GD, Agniveer GD, KP, WBP)'
                      : 'Competitive Exam Prep (SSC GD, Agniveer GD, KP, WBP)'}
                  </h2>
                  <p className="mt-1 text-sm text-slate-300/90">
                    {isBn
                      ? 'সাধারণ জ্ঞান · গণিত শর্টকাট · রিজনিং · সাধারণ বিজ্ঞান · ১০-প্রশ্নের স্প্রিন্ট ও ২০-প্রশ্নের মক টেস্ট'
                      : 'GK & Current Affairs · Math Shortcuts · Reasoning · General Science · 10-Q Sprint & 20-Q Mock Test'}
                  </p>
                  {examStats.testsCompleted > 0 && (
                    <p className="mt-2 font-mono-tabular text-xs text-slate-400">
                      {isBn
                        ? `সম্পন্ন টেস্ট: ${examStats.testsCompleted} · সঠিকতা: ${
                            examStats.totalQuestionsAnswered > 0
                              ? Math.round(
                                  (examStats.totalCorrect / examStats.totalQuestionsAnswered) * 100
                                )
                              : 0
                          }% · সেরা স্কোর: ${examStats.bestScore}`
                        : `Tests: ${examStats.testsCompleted} · Accuracy: ${
                            examStats.totalQuestionsAnswered > 0
                              ? Math.round(
                                  (examStats.totalCorrect / examStats.totalQuestionsAnswered) * 100
                                )
                              : 0
                          }% · Best Score: ${examStats.bestScore}`}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenExamArena}
                className="flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-[0_0_22px_rgba(16,185,129,0.32)] transition-transform duration-150 hover:bg-emerald-300 active:scale-[0.97] whitespace-nowrap"
              >
                <GraduationCap className="h-4 w-4" />
                <span>{isBn ? 'অনুশীলন শুরু করুন' : 'Start Practice'}</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Mini-Games Dashboard Grid */}
        <main className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {GAME_LIST.map((game) => {
            const gameStats = stats[game.id];
            const todayEntry = todayRecord.domains[game.id];
            const styles = ACCENT_STYLES[game.accent];
            const copy = getLocalizedGame(game.id, lang);

            return (
              <div
                key={game.id}
                className={`group relative flex flex-col rounded-2xl border border-slate-800/90 bg-[#0E1524]/92 transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#121B2E] ${styles.hoverBorder}`}
              >
                {/* Top-right accessible (?) How to Play button */}
                <button
                  type="button"
                  onClick={() => onOpenHelp(game.id)}
                  aria-label={isBn ? `কীভাবে খেলবেন: ${copy.title}` : `How to play ${copy.title}`}
                  title={isBn ? `কীভাবে খেলবেন: ${copy.title}` : `How to play ${copy.title}`}
                  className="absolute top-3.5 right-3.5 z-10 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800/90 bg-[#0A101C]/90 text-slate-400 transition-colors duration-150 hover:border-cyan-400/50 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
                >
                  <HelpCircle className="h-4 w-4" />
                </button>

                {/* Primary Card Click Area */}
                <button
                  type="button"
                  onClick={() => onStartGame(game.id)}
                  className="flex flex-1 flex-col justify-between rounded-2xl p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 sm:p-6"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4 pr-12">
                      <GameGlyph gameId={game.id} className="h-10 w-10 shrink-0" />
                      <div className="flex items-center gap-1.5 pt-1 text-xs text-slate-400">
                        {todayEntry ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
                            <Check className="h-3.5 w-3.5" />
                            {isBn ? 'আজ সম্পন্ন হয়েছে' : 'Done today'}
                          </span>
                        ) : (
                          <span>{isBn ? '৬০ সে · ∞ লেভেল' : '60s · ∞ Lv'}</span>
                        )}
                        <ArrowUpRight
                          className={`h-4 w-4 text-slate-500 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${styles.playText}`}
                        />
                      </div>
                    </div>

                    <div className="mt-4">
                      <p className={`text-xs font-medium ${styles.domainText}`}>{copy.domain}</p>
                      <h2 className="font-display mt-1 text-lg font-bold tracking-tight text-slate-50 sm:text-xl">
                        {copy.title}
                      </h2>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                        {copy.description}
                      </p>
                    </div>
                  </div>

                  {/* Clean Unboxed Personal Metrics Row */}
                  <div className="mt-5 flex w-full flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3.5 text-xs text-slate-400">
                    <div className="flex items-center gap-2">
                      <span>
                        {isBn ? 'সেরা' : 'Best'}{' '}
                        <strong className="font-mono-tabular font-semibold text-slate-200">
                          {gameStats.highScore > 0 ? gameStats.highScore.toLocaleString() : '—'}
                        </strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {isBn ? 'গতি' : 'Speed'}{' '}
                        <strong className="font-mono-tabular font-semibold text-slate-200">
                          {gameStats.bestReactionMs !== null ? `${gameStats.bestReactionMs} ms` : '—'}
                        </strong>
                      </span>
                    </div>

                    <span className="font-mono-tabular text-slate-400">
                      {gameStats.gamesPlayed > 0
                        ? isBn
                          ? `সর্বোচ্চ লেভেল ${gameStats.maxLevel}`
                          : `Lv ${gameStats.maxLevel} max`
                        : isBn
                          ? 'এখনো খেলা হয়নি'
                          : 'Unplayed'}
                    </span>
                  </div>
                </button>
              </div>
            );
          })}
        </main>

        {/* Compact Offline-Accessible Legal & Privacy Footer */}
        <footer className="mt-8 border-t border-slate-800/80 pt-5 pb-2">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-300 shrink-0" />
              <span>
                {isBn
                  ? 'Lumen Brain Game · ১০০% অফলাইন-বান্ধব ও নিরাপদ'
                  : 'Lumen Brain Game · 100% Offline-Ready & Privacy-First'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenLegal('privacy')}
                className="rounded-lg border border-emerald-400/35 bg-emerald-400/10 px-3 py-1.5 font-semibold text-emerald-200 transition-colors hover:bg-emerald-400/20"
              >
                {isBn ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('terms')}
                className="rounded-lg border border-slate-800 bg-[#0E1524] px-3 py-1.5 font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
              >
                {isBn ? 'শর্তাবলী' : 'Terms'}
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('contact')}
                className="rounded-lg border border-slate-800 bg-[#0E1524] px-3 py-1.5 font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
              >
                {isBn ? 'যোগাযোগ ও তথ্য' : 'Contact & About'}
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};
