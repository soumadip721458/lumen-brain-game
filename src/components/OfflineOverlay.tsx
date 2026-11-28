import React, { useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface OfflineOverlayProps {
  onRetry: () => boolean;
}

export const OfflineOverlay: React.FC<OfflineOverlayProps> = ({ onRetry }) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [checking, setChecking] = useState(false);
  const [stillOfflineMsg, setStillOfflineMsg] = useState(false);

  const handleRetryClick = () => {
    setChecking(true);
    setStillOfflineMsg(false);
    window.setTimeout(() => {
      const online = onRetry();
      setChecking(false);
      if (!online) {
        setStillOfflineMsg(true);
      }
    }, 350);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#060911]/90 p-4 backdrop-blur-md"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="offline-overlay-title"
      aria-describedby="offline-overlay-desc"
    >
      <div className="animate-lumen-enter w-full max-w-sm rounded-2xl border border-slate-800 bg-[#0F1625] p-6 text-center shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-400/10 text-amber-300">
          <WifiOff className="h-7 w-7" />
        </div>

        <h2
          id="offline-overlay-title"
          className="font-display mt-4 text-xl font-bold tracking-tight text-slate-50"
        >
          {isBn ? 'ইন্টারনেট সংযোগ প্রয়োজন' : 'Internet Connection Required'}
        </h2>

        <p
          id="offline-overlay-desc"
          className="mt-2 text-sm leading-relaxed text-slate-300"
        >
          {isBn
            ? 'খেলতে, দৈনিক কাজ সিঙ্ক করতে এবং বন্ধুদের চ্যালেঞ্জ করতে অনুগ্রহ করে মোবাইল ডেটা বা ওয়াই-ফাই চালু করুন।'
            : 'Please turn on mobile data or Wi-Fi to play, sync daily tasks, and challenge friends.'}
        </p>

        {stillOfflineMsg && (
          <p className="mt-3 text-xs font-medium text-rose-400" role="status">
            {isBn
              ? 'এখনও ইন্টারনেট সংযোগ পাওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
              : 'Still offline. Please check your Wi-Fi or mobile data and try again.'}
          </p>
        )}

        <button
          type="button"
          onClick={handleRetryClick}
          disabled={checking}
          className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition-transform duration-150 hover:bg-cyan-300 active:scale-[0.98] disabled:opacity-70 whitespace-nowrap"
        >
          <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
          <span>
            {checking
              ? isBn
                ? 'সংযোগ যাচাই হচ্ছে...'
                : 'Checking connection...'
              : isBn
                ? 'আবার চেষ্টা করুন'
                : 'Retry'}
          </span>
        </button>
      </div>
    </div>
  );
};
