import React, { useState } from 'react';
import { Download, PlusSquare, Share, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { soundEngine } from '../utils/sound';
import { hasConfiguredBannerAd } from './AdSlot';
import { LumenLogoMark } from './BrandMark';

const DISMISS_STORAGE_KEY = 'lumen_pwa_banner_dismissed';

function isDismissedForSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(DISMISS_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Sleek, dismissible floating "Install App" banner on the Home screen.
 * Triggers native `beforeinstallprompt` on Android/Chromium/Desktop, provides a crisp
 * 2-step guide on iOS Safari, and stays cleanly spaced above the bottom ad slot.
 */
export const PWAInstallBanner: React.FC = () => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const [dismissed, setDismissed] = useState<boolean>(() => isDismissedForSession());
  const [installing, setInstalling] = useState<boolean>(false);
  const [showIOSGuide, setShowIOSGuide] = useState<boolean>(false);

  // Never show when already installed in standalone mode, dismissed, or unsupported
  if (isInstalled || dismissed || (!isInstallable && !isIOS)) {
    return null;
  }

  const hasBottomAd = hasConfiguredBannerAd();

  const handleDismiss = () => {
    soundEngine.playTap();
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore sessionStorage restrictions
    }
  };

  const handleInstallClick = async () => {
    soundEngine.playTap();
    if (isInstallable) {
      setInstalling(true);
      const accepted = await install();
      setInstalling(false);
      if (accepted) {
        soundEngine.playLevelUp();
      }
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <div
        role="region"
        aria-label={isBn ? 'অ্যাপ ইনস্টল ব্যানার' : 'Install Lumen app'}
        className={`animate-lumen-enter fixed right-4 left-4 z-40 mx-auto max-w-md sm:right-6 sm:left-auto sm:mx-0 sm:w-[360px] ${
          hasBottomAd ? 'bottom-[88px] sm:bottom-[84px]' : 'bottom-5'
        }`}
      >
        <div className="flex items-center gap-3 rounded-2xl border border-cyan-400/35 bg-[#0D1526]/95 p-3 shadow-[0_12px_36px_rgba(0,0,0,0.55),0_0_24px_rgba(34,211,238,0.12)] backdrop-blur-md">
          <LumenLogoMark className="h-10 w-10 shrink-0" />

          <div className="min-w-0 flex-1">
            <p className="font-display truncate text-sm font-bold text-slate-50">
              {isBn ? 'লুমেন অ্যাপ ইনস্টল করুন' : 'Install Lumen App'}
            </p>
            <p className="truncate text-xs text-slate-400">
              {isBn
                ? 'এক ট্যাপেই হোম স্ক্রিনে ফুল-স্ক্রিন খেলুন'
                : 'One-tap full-screen play on home screen'}
            </p>
          </div>

          <button
            type="button"
            disabled={installing}
            onClick={handleInstallClick}
            className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-cyan-400 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-transform duration-150 hover:bg-cyan-300 active:scale-[0.97] disabled:opacity-60 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 stroke-[2.4]" />
            <span>
              {installing
                ? isBn
                  ? 'খুলছে...'
                  : 'Opening...'
                : isBn
                  ? 'ইনস্টল'
                  : 'Install App'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label={isBn ? 'ব্যানার বন্ধ করুন' : 'Dismiss install banner'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800/80 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* iOS Safari Add-to-Home-Screen 2-Step Modal */}
      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060911]/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="animate-lumen-enter w-full max-w-sm rounded-2xl border border-slate-800 bg-[#0F1625] p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <LumenLogoMark className="h-10 w-10 shrink-0" />
                <div>
                  <h2
                    id="ios-install-title"
                    className="font-display text-base font-bold text-slate-50"
                  >
                    {isBn ? 'iPhone / iPad-এ ইনস্টল করুন' : 'Install on iPhone / iPad'}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {isBn ? 'Safari থেকে ২টি সহজ ধাপ' : '2 quick steps in Safari'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ol className="mt-5 space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-3 rounded-xl border border-slate-800/80 bg-[#0A101C] p-3">
                <Share className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                <span>
                  {isBn ? (
                    <>
                      ১. Safari টুলবারের নিচে <strong className="text-slate-100">Share</strong> বাটনে
                      ট্যাপ করুন।
                    </>
                  ) : (
                    <>
                      1. Tap the <strong className="text-slate-100">Share</strong> button in your
                      Safari toolbar.
                    </>
                  )}
                </span>
              </li>
              <li className="flex items-start gap-3 rounded-xl border border-slate-800/80 bg-[#0A101C] p-3">
                <PlusSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                <span>
                  {isBn ? (
                    <>
                      ২. নিচে স্ক্রল করে{' '}
                      <strong className="text-slate-100">Add to Home Screen</strong> নির্বাচন করুন।
                    </>
                  ) : (
                    <>
                      2. Scroll down and tap{' '}
                      <strong className="text-slate-100">Add to Home Screen</strong>.
                    </>
                  )}
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 flex min-h-11 w-full items-center justify-center rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-transform duration-150 hover:bg-cyan-300 active:scale-[0.98]"
            >
              {isBn ? 'বুঝেছি' : 'Got It'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
