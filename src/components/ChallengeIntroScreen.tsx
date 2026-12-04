import React, { useState } from 'react';
import { Home, Play, Swords, Users } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { GameMeta } from '../types/game';
import { getLocalizedGame } from '../utils/i18n';
import { GameGlyph } from './BrandMark';
import { LanguageToggle } from './LanguageToggle';

interface ChallengeIntroScreenProps {
  mode: 'VS_LINK' | 'PASS_PLAY_P1' | 'PASS_PLAY_P2';
  game: GameMeta;
  seed: string;
  activePlayerName: string;
  opponentName?: string;
  targetScore?: number;
  allowEditPlayerName?: boolean;
  onStart: (finalPlayerName: string) => void;
  onCancel: () => void;
}

export const ChallengeIntroScreen: React.FC<ChallengeIntroScreenProps> = ({
  mode,
  game,
  seed,
  activePlayerName,
  opponentName,
  targetScore,
  allowEditPlayerName = false,
  onStart,
  onCancel,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const copy = getLocalizedGame(game.id, lang);

  const fallbackYou = isBn ? 'আপনি' : 'You';
  const [nameInput, setNameInput] = useState(
    activePlayerName && activePlayerName !== 'You' ? activePlayerName : fallbackYou
  );

  const isVsTarget = mode === 'VS_LINK' || mode === 'PASS_PLAY_P2';

  return (
    <div className="flex min-h-[100dvh] w-full overflow-x-clip items-center justify-center px-4 pt-safe pt-8 pb-24 sm:px-6">
      <div className="animate-lumen-enter w-full max-w-md rounded-2xl border border-slate-800 bg-[#0E1524] p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <GameGlyph gameId={game.id} className="h-12 w-12 shrink-0" />
          <div className="flex items-center gap-3">
            <span className="font-mono-tabular text-xs text-slate-400">
              {isBn ? 'সিড' : 'Seed'} #{seed}
            </span>
            <LanguageToggle compact />
          </div>
        </div>

        <div className="mt-5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-cyan-300">
            {mode === 'VS_LINK' ? (
              <>
                <Swords className="h-3.5 w-3.5" />
                <span>{isBn ? 'অনলাইন বনাম চ্যালেঞ্জ' : 'VS Battle Challenge'}</span>
              </>
            ) : (
              <>
                <Users className="h-3.5 w-3.5" />
                <span>{isBn ? 'পাস অ্যান্ড প্লে · ১v১' : 'Pass & Play · Local 1v1'}</span>
              </>
            )}
          </p>

          <h1 className="font-display mt-1.5 text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            {mode === 'VS_LINK' &&
              (isBn ? `${opponentName} আপনাকে চ্যালেঞ্জ করেছেন` : `${opponentName} challenged you`)}
            {mode === 'PASS_PLAY_P1' &&
              (isBn ? `${activePlayerName}-এর পালা` : `${activePlayerName}'s turn`)}
            {mode === 'PASS_PLAY_P2' &&
              (isBn ? `ডিভাইসটি ${activePlayerName}-কে দিন` : `Hand device to ${activePlayerName}`)}
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            {mode === 'VS_LINK' &&
              (isBn
                ? `আপনি ঠিক একই ৬০-সেকেন্ডের ${copy.title} রাউন্ড খেলবেন। জিততে তাদের স্কোর অতিক্রম করুন।`
                : `You will play the exact same 60-second ${copy.title} sequence. Beat their score to claim victory.`)}
            {mode === 'PASS_PLAY_P1' &&
              (isBn
                ? `${copy.title}-এ লক্ষ্য স্কোর তৈরি করুন। এরপর ডিভাইসটি ${opponentName}-কে দিন, যাতে তিনি একই ধাঁধা খেলেন।`
                : `Set the benchmark in ${copy.title}. Then pass the device so ${opponentName} tackles the exact same puzzles.`)}
            {mode === 'PASS_PLAY_P2' &&
              (isBn
                ? `একই ${copy.title} ধাঁধা লোড হয়েছে। ১v১ ম্যাচ জিততে ${opponentName}-এর স্কোর অতিক্রম করুন।`
                : `Exact same ${copy.title} puzzles loaded. Outscore ${opponentName} to win the 1v1 match.`)}
          </p>
        </div>

        {/* Target Score Callout */}
        {isVsTarget && typeof targetScore === 'number' && (
          <div className="mt-5 rounded-xl border border-slate-800 bg-[#0A101C] p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>
                {isBn ? `লক্ষ্য স্কোর (${opponentName})` : `Target to beat (${opponentName})`}
              </span>
              <span>{copy.title}</span>
            </div>
            <div className="font-mono-tabular mt-1 text-3xl font-bold text-amber-300">
              {targetScore.toLocaleString()}
              <span className="ml-1.5 text-xs font-normal text-slate-400">
                {isBn ? 'পয়েন্ট' : 'pts'}
              </span>
            </div>
          </div>
        )}

        {/* Editable player name for incoming link challenges */}
        {allowEditPlayerName && (
          <div className="mt-5">
            <label htmlFor="vs-player-name" className="block text-xs font-medium text-slate-400">
              {isBn ? 'আপনার নাম' : 'Your name'}
            </label>
            <input
              id="vs-player-name"
              type="text"
              maxLength={24}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder={isBn ? 'আপনার নাম' : 'Your name'}
              className="mt-1.5 w-full rounded-xl border border-slate-800 bg-[#0A101C] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/70 focus:outline-none"
            />
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() =>
              onStart(allowEditPlayerName ? nameInput.trim() || fallbackYou : activePlayerName)
            }
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition-transform duration-150 hover:bg-cyan-300 active:scale-[0.98] whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>
              {mode === 'VS_LINK'
                ? isBn
                  ? 'চ্যালেঞ্জ গ্রহণ করুন'
                  : 'Accept Challenge'
                : mode === 'PASS_PLAY_P1'
                  ? isBn
                    ? `${activePlayerName}-এর রাউন্ড শুরু করুন`
                    : `Start ${activePlayerName}'s Round`
                  : isBn
                    ? `${activePlayerName}-এর পালা শুরু করুন`
                    : `Start ${activePlayerName}'s Turn`}
            </span>
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-800 px-4 py-2.5 text-sm font-medium text-slate-400 transition-colors hover:border-slate-700 hover:text-slate-100 whitespace-nowrap"
          >
            <Home className="h-4 w-4" />
            <span>{isBn ? 'ড্যাশবোর্ডে ফিরুন' : 'Back to Dashboard'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
