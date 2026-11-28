import React from 'react';
import { Home, Play, RotateCcw } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { GameMeta } from '../types/game';
import { getLocalizedGame } from '../utils/i18n';
import { LanguageToggle } from './LanguageToggle';

interface PauseModalProps {
  game: GameMeta;
  score: number;
  timeRemaining: number;
  onResume: () => void;
  onRestart: () => void;
  onExit: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  game,
  score,
  timeRemaining,
  onResume,
  onRestart,
  onExit,
}) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const copy = getLocalizedGame(game.id, lang);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060911]/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
    >
      <div className="animate-lumen-enter w-full max-w-sm rounded-2xl border border-slate-800 bg-[#101726] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-400">{copy.domain}</p>
            <h2
              id="pause-modal-title"
              className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-50"
            >
              {isBn ? `${copy.title} · বিরতি` : `${copy.title} paused`}
            </h2>
          </div>
          <LanguageToggle compact />
        </div>

        <div className="mt-5 flex items-center justify-between border-y border-slate-800/90 py-3.5 text-sm">
          <div>
            <div className="text-xs text-slate-400">
              {isBn ? 'বর্তমান স্কোর' : 'Current score'}
            </div>
            <div className="font-mono-tabular mt-0.5 text-lg font-semibold text-slate-100">
              {score.toLocaleString()}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-400">
              {isBn ? 'বাকি সময়' : 'Time remaining'}
            </div>
            <div className="font-mono-tabular mt-0.5 text-lg font-semibold text-cyan-300">
              0:{Math.ceil(Math.max(0, timeRemaining)).toString().padStart(2, '0')}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition-transform duration-150 hover:bg-cyan-300 active:scale-[0.98] whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-current" />
            {isBn ? 'পুনরায় শুরু' : 'Resume'}
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/70 px-5 py-2.5 text-sm font-medium text-slate-200 transition-colors duration-150 hover:border-slate-600 hover:text-white whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            {isBn ? 'রাউন্ড রিস্টার্ট' : 'Restart Round'}
          </button>

          <button
            type="button"
            onClick={onExit}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium text-slate-400 transition-colors duration-150 hover:bg-slate-800/60 hover:text-slate-100 whitespace-nowrap"
          >
            <Home className="h-4 w-4" />
            {isBn ? 'ড্যাশবোর্ডে ফিরুন' : 'Back to Dashboard'}
          </button>
        </div>
      </div>
    </div>
  );
};
