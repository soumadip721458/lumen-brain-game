import React from 'react';
import { HelpCircle, Pause, Swords, Volume2, VolumeX } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { AccentTone, GameMeta, ROUND_DURATION_SECONDS } from '../types/game';
import { formatLevel, getLocalizedGame } from '../utils/i18n';
import { LanguageToggle } from './LanguageToggle';

interface VsTargetInfo {
  opponentName: string;
  targetScore: number;
}

interface GameHudProps {
  game: GameMeta;
  timeRemaining: number;
  score: number;
  streak: number;
  multiplier: number;
  level: number;
  muted: boolean;
  activePlayerLabel?: string;
  vsTarget?: VsTargetInfo | null;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenHelp: () => void;
}

const ACCENT_BAR: Record<AccentTone, string> = {
  cyan: 'bg-cyan-400',
  emerald: 'bg-emerald-400',
  amber: 'bg-amber-400',
  sky: 'bg-sky-400',
  violet: 'bg-violet-400',
  teal: 'bg-teal-400',
  rose: 'bg-rose-400',
};

export const GameHud: React.FC<GameHudProps> = ({
  game,
  timeRemaining,
  score,
  streak,
  multiplier,
  level,
  muted,
  activePlayerLabel,
  vsTarget,
  onToggleMute,
  onPause,
  onOpenHelp,
}) => {
  const { lang, setLang } = useLanguage();
  const isBn = lang === 'bn';
  const copy = getLocalizedGame(game.id, lang);

  const clampedTime = Math.max(0, timeRemaining);
  const progressPct = Math.max(0, Math.min(100, (clampedTime / ROUND_DURATION_SECONDS) * 100));
  const isUrgent = clampedTime <= 10;
  const formattedSeconds = Math.ceil(clampedTime).toString().padStart(2, '0');

  const vsAhead = vsTarget ? score - vsTarget.targetScore : 0;
  const vsFillRatio = vsTarget
    ? Math.max(0, Math.min(1, score / Math.max(1, vsTarget.targetScore)))
    : 0;
  const vsBeaten = Boolean(vsTarget && score > vsTarget.targetScore);

  return (
    <header className="w-full shrink-0 border-b border-slate-800/80 bg-[#0A101C]/95 backdrop-blur-md pt-safe">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6">
        {/* Left: Pause & Game Context */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onPause}
            aria-label={isBn ? 'বিরতি' : 'Pause game'}
            title={isBn ? 'বিরতি' : 'Pause'}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/90 text-slate-300 transition-colors duration-150 hover:border-slate-700 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <Pause className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <div className="font-display truncate text-sm font-semibold tracking-tight text-slate-100 sm:text-base">
              {copy.title}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              {activePlayerLabel && (
                <>
                  <span className="truncate font-medium text-amber-300">{activePlayerLabel}</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span className="tabular-nums shrink-0 text-slate-300">
                {formatLevel(level, lang)}
              </span>
              <span className="hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <span className="hidden truncate sm:inline">{copy.domain}</span>
            </div>
          </div>
        </div>

        {/* Center: 60-Second Countdown */}
        <div className="flex shrink-0 flex-col items-center">
          <div
            className={`font-mono-tabular text-xl font-bold tracking-tight sm:text-2xl ${
              isUrgent ? 'text-rose-400' : 'text-slate-50'
            }`}
            aria-live="off"
          >
            0:{formattedSeconds}
          </div>
          <span className="text-[11px] text-slate-400 whitespace-nowrap">
            {isUrgent ? (isBn ? 'শেষ মুহূর্ত' : 'Final seconds') : isBn ? 'সময়' : 'Time left'}
          </span>
        </div>

        {/* Right: Score, Streak Multiplier, Language, Help & Sound */}
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="text-right">
            <div className="font-mono-tabular text-lg font-bold leading-tight text-slate-50 sm:text-xl">
              {score.toLocaleString()}
            </div>
            <div className="flex items-center justify-end gap-1 text-xs">
              <span
                className={`font-mono-tabular font-semibold ${
                  multiplier >= 2
                    ? 'text-amber-400'
                    : multiplier > 1
                      ? 'text-emerald-400'
                      : 'text-slate-400'
                }`}
              >
                ×{multiplier.toFixed(1)}
              </span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums text-slate-400 whitespace-nowrap">
                {isBn ? `${streak} ধারাবাহিক` : `${streak} streak`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Compact single-tap toggle on small phones; full EN | বাংলা switcher on sm+ */}
            <button
              type="button"
              onClick={() => setLang(isBn ? 'en' : 'bn')}
              aria-label={isBn ? 'Switch to English' : 'বাংলায় পরিবর্তন করুন'}
              className="flex h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/90 px-2 text-xs font-semibold text-cyan-300 transition-colors hover:border-cyan-400/50 sm:hidden whitespace-nowrap"
            >
              {isBn ? 'EN' : 'বাংলা'}
            </button>
            <div className="hidden sm:block">
              <LanguageToggle compact />
            </div>

            <button
              type="button"
              onClick={onOpenHelp}
              aria-label={isBn ? `কীভাবে খেলবেন: ${copy.title}` : `How to play ${copy.title}`}
              title={isBn ? `কীভাবে খেলবেন: ${copy.title}` : `How to play ${copy.title}`}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/90 text-slate-300 transition-colors duration-150 hover:border-cyan-400/50 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={
                muted
                  ? isBn
                    ? 'শব্দ চালু করুন'
                    : 'Unmute sound effects'
                  : isBn
                    ? 'শব্দ বন্ধ করুন'
                    : 'Mute sound effects'
              }
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/90 text-slate-300 transition-colors duration-150 hover:border-slate-700 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-slate-500" />
              ) : (
                <Volume2 className="h-4 w-4 text-cyan-300" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Live VS Battle Target Score Bar */}
      {vsTarget && (
        <div className="border-t border-slate-800/70 bg-[#0D1525]/95 px-4 py-2 sm:px-6">
          <div className="mx-auto max-w-5xl">
            <div className="flex items-center justify-between gap-3 text-xs">
              <div className="flex min-w-0 items-center gap-1.5 text-slate-300">
                <Swords className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span className="truncate">
                  {isBn ? 'বনাম' : 'VS'}{' '}
                  <strong className="font-semibold text-slate-100">{vsTarget.opponentName}</strong>
                </span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono-tabular shrink-0 text-slate-400">
                  {isBn ? 'লক্ষ্য' : 'Target'} {vsTarget.targetScore.toLocaleString()}
                </span>
              </div>

              <span
                className={`font-mono-tabular shrink-0 font-semibold ${
                  vsBeaten
                    ? 'text-emerald-400'
                    : vsAhead === 0
                      ? 'text-amber-300'
                      : 'text-cyan-300'
                }`}
              >
                {vsBeaten
                  ? isBn
                    ? `+${vsAhead.toLocaleString()} এগিয়ে`
                    : `+${vsAhead.toLocaleString()} ahead`
                  : vsAhead === 0
                    ? isBn
                      ? 'সমান স্কোর'
                      : 'Tied'
                    : isBn
                      ? `আরও ${Math.abs(vsAhead).toLocaleString()} বাকি`
                      : `${Math.abs(vsAhead).toLocaleString()} to beat`}
              </span>
            </div>

            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
              <div
                className={`h-full origin-left rounded-full transition-all duration-150 ${
                  vsBeaten ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
                style={{ transform: `scaleX(${vsFillRatio})` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Razor-thin countdown progress bar */}
      <div className="h-1 w-full overflow-hidden bg-slate-900">
        <div
          className={`h-full origin-left transition-colors duration-200 ${
            isUrgent ? 'bg-rose-400' : ACCENT_BAR[game.accent]
          }`}
          style={{ transform: `scaleX(${progressPct / 100})` }}
        />
      </div>
    </header>
  );
};
