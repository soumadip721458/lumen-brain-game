import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Heart,
  Home,
  MessageCircle,
  RotateCcw,
  Share2,
  Swords,
  TrendingUp,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  DailyRecord,
  GAME_LIST,
  GameMeta,
  RoundComparison,
} from '../types/game';
import { formatLevel, getLocalizedGame } from '../utils/i18n';
import {
  buildChallengeShareMessage,
  buildChallengeUrl,
  buildWhatsAppShareUrl,
} from '../utils/rng';
import { LanguageToggle } from './LanguageToggle';

interface SummaryModalProps {
  game: GameMeta;
  comparison: RoundComparison;
  todayRecord: DailyRecord;
  playerName: string;
  autoAdvance: boolean;
  autoAdvancePaused?: boolean;
  autoShowShareBanner?: boolean;
  canRevive: boolean;
  onToggleAutoAdvance: () => void;
  onContinueNextLevel: (nextLevel: number) => void;
  onReviveCurrentLevel: (reviveLevel: number) => void;
  onRestartFromLevelOne: () => void;
  onOpenChallenge: () => void;
  onDashboard: () => void;
}

const AUTO_ADVANCE_SECONDS = 5;

export const SummaryModal: React.FC<SummaryModalProps> = ({
  game,
  comparison,
  todayRecord,
  playerName,
  autoAdvance,
  autoAdvancePaused = false,
  autoShowShareBanner = false,
  canRevive,
  onToggleAutoAdvance,
  onContinueNextLevel,
  onReviveCurrentLevel,
  onRestartFromLevelOne,
  onOpenChallenge,
  onDashboard,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const copy = getLocalizedGame(game.id, lang);

  const [copied, setCopied] = useState(false);
  const [countdown, setCountdown] = useState<number>(AUTO_ADVANCE_SECONDS);
  const [shareReviveDrawerOpen, setShareReviveDrawerOpen] = useState<boolean>(false);
  const [reviveShareUnlocked, setReviveShareUnlocked] = useState<boolean>(false);
  const [reviveNotice, setReviveNotice] = useState<string | null>(null);

  const {
    metrics,
    previousHighScore,
    isNewHighScore,
    scoreDelta,
    previousBestReactionMs,
    isNewBestReaction,
    reactionDeltaMs,
    dailyBrainScore,
    previousDailyBrainScore,
  } = comparison;

  // Lock progression strictly to THIS selected game: advance continuously into the next infinite level
  const nextContinueLevel =
    metrics.correctCount > 0
      ? Math.max(metrics.endLevel, metrics.maxLevel) + 1
      : Math.max(1, metrics.startLevel);

  const completedTodayCount = GAME_LIST.filter((g) => Boolean(todayRecord.domains[g.id])).length;
  const brainScoreGain = dailyBrainScore - previousDailyBrainScore;
  const totalAttempts = metrics.correctCount + metrics.wrongCount;

  const reviveTargetLevel = Math.max(1, metrics.endLevel, metrics.maxLevel);
  const effectiveAutoAdvancePaused =
    autoAdvancePaused || shareReviveDrawerOpen || reviveShareUnlocked;

  // Optional 5-second hands-free auto-advance into the next level of the SAME game
  useEffect(() => {
    if (!autoAdvance || effectiveAutoAdvancePaused || autoShowShareBanner) {
      setCountdown(AUTO_ADVANCE_SECONDS);
      return;
    }

    setCountdown(AUTO_ADVANCE_SECONDS);
    let remaining = AUTO_ADVANCE_SECONDS;
    const timer = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        window.clearInterval(timer);
        onContinueNextLevel(nextContinueLevel);
      } else {
        setCountdown(remaining);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    autoAdvance,
    effectiveAutoAdvancePaused,
    autoShowShareBanner,
    nextContinueLevel,
    onContinueNextLevel,
  ]);

  const challengePayload = useMemo(
    () => ({
      gameId: metrics.gameId,
      seed: metrics.seed,
      targetScore: metrics.score,
      challengerName: playerName.trim() || (isBn ? 'বন্ধু' : 'Friend'),
      challengerAccuracy: metrics.accuracy,
      challengerReactionMs: metrics.avgReactionMs || undefined,
      challengerLevel: metrics.maxLevel,
    }),
    [metrics, playerName, isBn]
  );

  const challengeUrl = useMemo(() => buildChallengeUrl(challengePayload), [challengePayload]);
  const whatsappUrl = useMemo(
    () => buildWhatsAppShareUrl(challengePayload, copy.title, lang),
    [challengePayload, copy.title, lang]
  );

  const handleCopyChallenge = async (): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(challengeUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
      return true;
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = challengeUrl;
      textarea.className = 'fixed -left-[9999px] opacity-0';
      document.body.appendChild(textarea);
      textarea.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } finally {
        document.body.removeChild(textarea);
      }
      if (ok) {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      }
      return ok;
    }
  };

  /**
   * Viral "Share Challenge to Revive (+1 Life)" handler (1 revive per round).
   *
   * NATIVE APK / ADMOB REWARDED AD HOOK:
   * If wrapping Lumen as an Android/iOS APK (Capacitor / Cordova / TWA WebView),
   * plug in native AdMob Rewarded Video right here before falling back to Web Share:
   *
   *   const nativeBridge = (window as unknown as { LumenAdMob?: { showRewarded: () => Promise<boolean> } }).LumenAdMob;
   *   if (nativeBridge) {
   *     const rewarded = await nativeBridge.showRewarded();
   *     if (rewarded) onReviveCurrentLevel(reviveTargetLevel);
   *     return;
   *   }
   */
  const handleShareToRevive = async () => {
    if (!canRevive) return;
    setReviveNotice(null);

    if (reviveShareUnlocked) {
      onReviveCurrentLevel(reviveTargetLevel);
      return;
    }

    const shareTitle = isBn ? '🧠 লুমেন মাইন্ড ব্যাটল!' : '🧠 Lumen Mind Battle!';
    const shareText = buildChallengeShareMessage(challengePayload, copy.title, lang);

    // 1. Prefer native mobile Web Share API when supported
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: challengeUrl,
        });
        setReviveShareUnlocked(true);
        onReviveCurrentLevel(reviveTargetLevel);
        return;
      } catch (err) {
        const isAbort = err instanceof DOMException && err.name === 'AbortError';
        if (isAbort) {
          setReviveNotice(
            isBn
              ? '+১ লাইফ পেতে শেয়ার সম্পন্ন করুন অথবা নিচে থেকে লিংক কপি করুন।'
              : 'Complete sharing (or use WhatsApp / Copy Link below) to unlock +1 Life.'
          );
          setShareReviveDrawerOpen(true);
          return;
        }
        // Fall through to WhatsApp + Clipboard share options
      }
    }

    // 2. Fallback on desktop / embedded browsers: show WhatsApp + Copy Link options
    setShareReviveDrawerOpen(true);
  };

  const handleCopyChallengeForRevive = async () => {
    if (!canRevive) return;
    const ok = await handleCopyChallenge();
    if (ok) {
      setReviveShareUnlocked(true);
      setReviveNotice(
        isBn
          ? 'চ্যালেঞ্জ লিংক কপি হয়েছে! +১ লাইফ আনলক হয়েছে।'
          : 'Challenge link copied! +1 Life unlocked.'
      );
    }
  };

  const handleWhatsAppShareForRevive = () => {
    if (!canRevive) return;
    setReviveShareUnlocked(true);
    setReviveNotice(
      isBn
        ? 'হোয়াটসঅ্যাপ শেয়ার খোলা হয়েছে! +১ লাইফ আনলক হয়েছে।'
        : 'WhatsApp share opened! +1 Life unlocked.'
    );
  };

  const highScoreComparisonText = (() => {
    if (previousHighScore === 0) {
      if (isBn) {
        return metrics.score > 0
          ? 'প্রথম রেকর্ডকৃত মানদণ্ড'
          : 'মানদণ্ড তৈরি করতে উত্তর দিন';
      }
      return metrics.score > 0 ? 'First recorded benchmark' : 'Complete prompts to set a benchmark';
    }
    if (isNewHighScore) {
      return isBn
        ? `আগের সেরার চেয়ে +${scoreDelta.toLocaleString()} বেশি (${previousHighScore.toLocaleString()})`
        : `+${scoreDelta.toLocaleString()} above previous best (${previousHighScore.toLocaleString()})`;
    }
    if (scoreDelta === 0) {
      return isBn
        ? `ব্যক্তিগত সেরার সমান (${previousHighScore.toLocaleString()})`
        : `Matched personal best (${previousHighScore.toLocaleString()})`;
    }
    return isBn
      ? `ব্যক্তিগত সেরার চেয়ে ${Math.abs(scoreDelta).toLocaleString()} কম (${previousHighScore.toLocaleString()})`
      : `${Math.abs(scoreDelta).toLocaleString()} below personal best (${previousHighScore.toLocaleString()})`;
  })();

  const reactionComparisonText = (() => {
    if (metrics.avgReactionMs === 0) {
      return isBn ? 'কোনো সময়ের ট্যাপ রেকর্ড হয়নি' : 'No timed taps recorded';
    }
    if (previousBestReactionMs === null) {
      return isBn ? 'প্রথম গতির মানদণ্ড' : 'First speed baseline';
    }
    if (isNewBestReaction && reactionDeltaMs !== null && reactionDeltaMs < 0) {
      return isBn
        ? `আগের সেরার চেয়ে ${Math.abs(reactionDeltaMs)} ms দ্রুত (${previousBestReactionMs} ms)`
        : `${Math.abs(reactionDeltaMs)} ms faster than best (${previousBestReactionMs} ms)`;
    }
    if (reactionDeltaMs === 0) {
      return isBn
        ? `সেরা গতির সমান (${previousBestReactionMs} ms)`
        : `Matched best speed (${previousBestReactionMs} ms)`;
    }
    return isBn
      ? `সেরা গতি: ${previousBestReactionMs} ms`
      : `Best speed: ${previousBestReactionMs} ms`;
  })();

  return (
    <div className="flex min-h-[100dvh] w-full overflow-x-hidden items-center justify-center px-4 pt-safe pb-nav-safe sm:px-6">
      <div className="animate-lumen-enter mt-6 w-full max-w-2xl rounded-2xl border border-slate-800/90 bg-[#0E1524] p-6 sm:mt-10 sm:p-8">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="font-semibold text-cyan-300">{copy.title}</span>
              <span aria-hidden="true">·</span>
              <span>{copy.domain}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {formatLevel(metrics.startLevel, lang)} → {formatLevel(metrics.maxLevel, lang)}
              </span>
            </div>
            <h1 className="font-display mt-2 text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
              {isBn ? 'দৈনিক ব্রেইন স্কোর' : 'Daily Brain Score'}
            </h1>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            <LanguageToggle compact />
            <div className="text-left sm:text-right">
              <div className="flex items-baseline gap-1.5 sm:justify-end">
                <span className="font-mono-tabular text-4xl font-bold tracking-tight text-cyan-300">
                  {dailyBrainScore}
                </span>
                <span className="font-mono-tabular text-sm text-slate-500">/ 1000</span>
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                {brainScoreGain > 0 ? (
                  <span className="text-emerald-400">
                    {isBn
                      ? `আজ +${brainScoreGain} পয়েন্ট অর্জিত`
                      : `+${brainScoreGain} points gained today`}
                  </span>
                ) : (
                  <span>
                    {isBn
                      ? `আজ ${GAME_LIST.length}টির মধ্যে ${completedTodayCount}টি সম্পন্ন`
                      : `${completedTodayCount} of ${GAME_LIST.length} drills completed today`}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Auto-visible Seeded Share Box when player started a Seeded Challenge Round */}
        {autoShowShareBanner && (
          <div className="mt-6 rounded-xl border border-cyan-400/35 bg-cyan-400/5 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-cyan-300">
                {isBn
                  ? `সিডেড চ্যালেঞ্জ প্রস্তুত · #${metrics.seed}`
                  : `Seeded Challenge Ready · #${metrics.seed}`}
              </span>
              <span className="text-slate-400">
                {isBn
                  ? `${metrics.score.toLocaleString()} স্কোর ভাঙতে বন্ধুকে পাঠান`
                  : `Send to a friend to beat ${metrics.score.toLocaleString()} pts`}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleCopyChallenge}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 transition-transform duration-150 hover:bg-cyan-300 active:scale-[0.98] whitespace-nowrap"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>
                  {copied
                    ? isBn
                      ? 'লিংক কপি হয়েছে'
                      : 'Link Copied'
                    : isBn
                      ? 'চ্যালেঞ্জ লিংক কপি করুন'
                      : 'Copy Challenge Link'}
                </span>
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-400/15 px-4 py-2 text-sm font-semibold text-emerald-200 transition-colors hover:bg-emerald-400/25 whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4" />
                <span>{isBn ? 'হোয়াটসঅ্যাপে শেয়ার করুন' : 'Share on WhatsApp'}</span>
              </a>
            </div>
          </div>
        )}

        {/* Primary Round Score & High Score Comparison */}
        <div className="mt-6 flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-6 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>{isBn ? 'রাউন্ড স্কোর' : 'Round score'}</span>
              {isNewHighScore && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
                    <TrendingUp className="h-3.5 w-3.5" />
                    {isBn ? 'নতুন সেরা স্কোর' : 'New high score'}
                  </span>
                </>
              )}
            </div>
            <div className="font-mono-tabular mt-1 text-4xl font-bold tracking-tight text-slate-50 sm:text-5xl">
              {metrics.score.toLocaleString()}
            </div>
            <p className="mt-1.5 text-sm text-slate-400">{highScoreComparisonText}</p>
          </div>

          <div className="flex items-center gap-6 text-sm">
            <div>
              <div className="text-xs text-slate-400">
                {isBn ? 'সর্বোচ্চ ধারাবাহিকতা' : 'Peak streak'}
              </div>
              <div className="font-mono-tabular mt-0.5 text-lg font-semibold text-amber-400">
                {metrics.maxStreak}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">
                {isBn ? 'সর্বোচ্চ লেভেল' : 'Max level'}
              </div>
              <div className="font-mono-tabular mt-0.5 text-lg font-semibold text-slate-100">
                {formatLevel(metrics.maxLevel, lang)}
              </div>
            </div>
          </div>
        </div>

        {/* Core Metrics Row: Accuracy & Reaction Speed */}
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <div className="text-xs text-slate-400">{isBn ? 'নির্ভুলতা' : 'Accuracy'}</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono-tabular text-3xl font-bold text-slate-50">
                {metrics.accuracy}%
              </span>
              <span className="font-mono-tabular text-xs text-slate-400">
                {isBn
                  ? `${totalAttempts}-এর মধ্যে ${metrics.correctCount} সঠিক`
                  : `${metrics.correctCount} / ${totalAttempts} correct`}
              </span>
            </div>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-400 transition-transform duration-300"
                style={{ width: `${metrics.accuracy}%` }}
              />
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-400">
              {isBn ? 'গড় প্রতিক্রিয়া গতি' : 'Average reaction speed'}
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono-tabular text-3xl font-bold text-slate-50">
                {metrics.avgReactionMs > 0 ? `${metrics.avgReactionMs} ms` : '—'}
              </span>
              {isNewBestReaction && metrics.avgReactionMs > 0 && previousBestReactionMs !== null && (
                <span className="text-xs font-medium text-emerald-400">
                  {isBn ? 'ব্যক্তিগত সেরা' : 'Personal best'}
                </span>
              )}
            </div>
            <p className="mt-2 text-xs text-slate-400">{reactionComparisonText}</p>
          </div>
        </div>

        {/* Daily 7-Discipline Breakdown */}
        <div className="mt-7 border-t border-slate-800/80 pt-6">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{isBn ? 'আজকের ব্রেইন বিশ্লেষণ' : "Today's cognitive breakdown"}</span>
            <span className="tabular-nums">
              {isBn
                ? `${completedTodayCount} / ${GAME_LIST.length} সম্পন্ন`
                : `${completedTodayCount} / ${GAME_LIST.length} completed`}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {GAME_LIST.map((item) => {
              const entry = todayRecord.domains[item.id];
              const isCurrent = item.id === game.id;
              const itemCopy = getLocalizedGame(item.id, lang);
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border px-3 py-2.5 ${
                    isCurrent
                      ? 'border-cyan-400/40 bg-cyan-400/5'
                      : 'border-slate-800/90 bg-slate-900/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-xs font-medium text-slate-200">
                      {itemCopy.title}
                    </span>
                    {entry && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
                  </div>
                  <div className="font-mono-tabular mt-1 text-sm font-semibold text-slate-100">
                    {entry ? `${entry.domainPoints}` : '—'}
                    <span className="text-[11px] font-normal text-slate-500"> / 250</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Locked Single-Game Continuous Progression Actions */}
        <div className="mt-7 space-y-3 border-t border-slate-800/80 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>
              {isBn
                ? `${copy.title}-এ লক করা · অসীম ধারাবাহিক লেভেল`
                : `Locked to ${copy.title} · Continuous infinite levels`}
            </span>
            {!autoShowShareBanner && (
              <button
                type="button"
                role="switch"
                aria-checked={autoAdvance}
                onClick={onToggleAutoAdvance}
                className="flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white"
              >
                <span>
                  {isBn ? 'অটো-অ্যাডভান্স' : 'Auto-advance'}
                  {autoAdvance && !effectiveAutoAdvancePaused
                    ? isBn
                      ? ` (${countdown} সে)`
                      : ` (${countdown}s)`
                    : ''}
                </span>
                <span
                  className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                    autoAdvance ? 'bg-cyan-400' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`h-4 w-4 rounded-full bg-slate-950 transition-transform ${
                      autoAdvance ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </span>
              </button>
            )}
          </div>

          {/* Viral "Share Challenge to Revive (+1 Life)" (1 revive per round; AdMob APK hook ready) */}
          {canRevive ? (
            <div className="space-y-2.5">
              {reviveShareUnlocked ? (
                <button
                  id="share-revive-btn"
                  type="button"
                  onClick={() => onReviveCurrentLevel(reviveTargetLevel)}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-3 text-sm font-bold text-slate-950 transition-transform duration-150 hover:bg-emerald-300 active:scale-[0.99]"
                >
                  <Heart className="h-4 w-4 shrink-0 fill-current" />
                  <span>
                    {isBn
                      ? `+১ লাইফ আনলক হয়েছে · ${formatLevel(reviveTargetLevel, lang)} পুনরায় শুরু করুন`
                      : `+1 Life Unlocked · Resume ${formatLevel(reviveTargetLevel, lang)}`}
                  </span>
                </button>
              ) : (
                <button
                  id="share-revive-btn"
                  type="button"
                  onClick={handleShareToRevive}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-400/12 px-4 py-3 text-sm font-semibold text-emerald-200 transition-all duration-150 hover:border-emerald-400/80 hover:bg-emerald-400/20 active:scale-[0.99]"
                >
                  <Share2 className="h-4 w-4 shrink-0 text-emerald-300" />
                  <span>
                    {isBn
                      ? `রিভাইভ করতে চ্যালেঞ্জ শেয়ার করুন (+১ লাইফ · ${formatLevel(reviveTargetLevel, lang)})`
                      : `Share Challenge to Revive (+1 Life · ${formatLevel(reviveTargetLevel, lang)})`}
                  </span>
                </button>
              )}

              {shareReviveDrawerOpen && !reviveShareUnlocked && (
                <div className="rounded-xl border border-emerald-400/30 bg-[#0A1320] p-3.5">
                  <p className="text-xs text-slate-300">
                    {isBn
                      ? 'এই রাউন্ডের জন্য +১ রিভাইভ আনলক করতে হোয়াটসঅ্যাপে চ্যালেঞ্জ পাঠান অথবা লিংক কপি করুন:'
                      : 'Share your challenge on WhatsApp or copy the link to unlock +1 Life for this round:'}
                  </p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handleWhatsAppShareForRevive}
                      className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-400/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-400/25 whitespace-nowrap"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>{isBn ? 'হোয়াটসঅ্যাপে শেয়ার করুন' : 'Share on WhatsApp'}</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyChallengeForRevive}
                      className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-cyan-400/45 bg-cyan-400/12 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-400/20 whitespace-nowrap"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>{isBn ? 'লিংক কপি ও আনলক করুন' : 'Copy Link & Unlock +1 Life'}</span>
                    </button>
                  </div>
                </div>
              )}

              {reviveNotice && (
                <p className="text-center text-xs text-emerald-300/90" role="status">
                  {reviveNotice}
                </p>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-800/80 bg-[#0A101C] px-4 py-2.5 text-xs text-slate-500">
              <Heart className="h-3.5 w-3.5 text-slate-600" />
              <span>
                {isBn
                  ? 'এই রাউন্ডে ১ বার রিভাইভ ব্যবহৃত হয়েছে · নতুন রাউন্ডে আবার আনলক হবে'
                  : '1 revive used this round · Start a fresh round to unlock again'}
              </span>
            </div>
          )}

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={onOpenChallenge}
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-amber-400/45 bg-amber-400/10 px-4 py-2.5 text-sm font-semibold text-amber-200 transition-colors hover:bg-amber-400/20 whitespace-nowrap"
            >
              <Swords className="h-4 w-4" />
              <span>{isBn ? 'বন্ধুকে চ্যালেঞ্জ করুন' : 'Challenge a Friend'}</span>
            </button>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={onRestartFromLevelOne}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-100 transition-colors duration-150 hover:border-slate-600 hover:bg-slate-800 whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isBn ? 'লেভেল ১ থেকে শুরু' : 'Restart Lv 1'}</span>
              </button>

              <button
                type="button"
                onClick={() => onContinueNextLevel(nextContinueLevel)}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-transform duration-150 hover:bg-cyan-300 active:scale-[0.98] whitespace-nowrap"
              >
                <span>
                  {isBn
                    ? `চালিয়ে যান · লেভেল ${nextContinueLevel}`
                    : `Continue · Level ${nextContinueLevel}`}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onDashboard}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-medium text-slate-400 transition-colors duration-150 hover:bg-slate-800/50 hover:text-slate-100 whitespace-nowrap"
          >
            <Home className="h-3.5 w-3.5" />
            <span>
              {isBn ? 'ড্যাশবোর্ডে ফিরুন (গেম পরিবর্তন)' : 'Back to Dashboard (Switch Game)'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
