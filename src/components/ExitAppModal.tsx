import React from 'react';
import { LogOut } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { LumenLogoMark } from './BrandMark';

interface ExitAppModalProps {
  onCancel: () => void;
  onConfirmExit: () => void;
}

/**
 * Native Android-style Back-button exit confirmation modal shown on the Home Dashboard.
 */
export const ExitAppModal: React.FC<ExitAppModalProps> = ({ onCancel, onConfirmExit }) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="lumen-exit-dialog-title"
      aria-describedby="lumen-exit-dialog-desc"
      onClick={onCancel}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#04070D]/80 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-lumen-enter w-full max-w-sm rounded-2xl border border-slate-800/90 bg-[#0D1526] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.75)]"
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-400/10">
            <LumenLogoMark className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <h2
              id="lumen-exit-dialog-title"
              className="font-display text-lg font-bold tracking-tight text-slate-50"
            >
              {isBn ? 'লুমেন ব্রেইন গেম থেকে বের হবেন?' : 'Exit Lumen Brain Game?'}
            </h2>
            <p id="lumen-exit-dialog-desc" className="mt-0.5 text-xs text-slate-400">
              {isBn
                ? 'আপনার সকল স্কোর ও অগ্রগতি নিরাপদে সংরক্ষিত আছে।'
                : 'Your scores, XP, and offline progress are safely saved.'}
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex min-h-11 items-center justify-center rounded-xl border border-slate-700/90 bg-slate-900/90 px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 hover:text-white active:scale-[0.98]"
          >
            {isBn ? 'বাতিল' : 'Cancel'}
          </button>

          <button
            type="button"
            onClick={onConfirmExit}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-rose-400 active:scale-[0.98]"
          >
            <LogOut className="h-4 w-4" />
            <span>{isBn ? 'বের হন' : 'Exit'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
