import React, { useState } from 'react';
import { MoreVertical, PlusSquare, Share, X } from 'lucide-react';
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
 * Dismissible mobile bottom banner for one-tap PWA installation.
 * - Triggers native `beforeinstallprompt` on Android/Chromium mobile browsers.
 * - Shows a crisp 2-step "Tap Share -> Add to Home Screen" tooltip for iPhone/Safari users.
 * - Automatically hides when already running in standalone mode or dismissed.
 */
export const PWAInstallBanner: React.FC = () => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const { isInstallable, isInstalled, isStandaloneApp, isIOS, isMobile, install } = usePWAInstall();

  const [dismissed, setDismissed] = useState<boolean>(() => isDismissedForSession());
  const [installing, setInstalling] = useState<boolean>(false);
  const [showStepTooltip, setShowStepTooltip] = useState<boolean>(false);

  // Never show when already installed in standalone/TWA/WebView mode, dismissed, or non-mobile desktop
  if (isInstalled || isStandaloneApp || dismissed || (!isMobile && !isIOS)) {
    return null;
  }

  const hasBottomAd = hasConfiguredBannerAd();

  const handleDismiss = () => {
    soundEngine.playTap();
    setShowStepTooltip(false);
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
      setShowStepTooltip(false);
      setInstalling(true);
      const accepted = await install();
      setInstalling(false);
      if (accepted) {
        soundEngine.playLevelUp();
      }
      return;
    }
    setShowStepTooltip((prev) => !prev);
  };

  return (
    <div
      role="region"
      aria-label={isBn ? 'অ্যাপ ইনস্টল ব্যানার' : 'Install Lumen app'}
      className={`animate-lumen-enter fixed right-3 left-3 z-40 mx-auto max-w-md md:hidden ${
        hasBottomAd ? 'bottom-[82px]' : 'bottom-4'
      }`}
    >
      {/* Inline 2-step tooltip above the mobile bottom banner for iPhone/Safari (and fallback browsers) */}
      {showStepTooltip && (
        <div
          role="dialog"
          aria-label={isBn ? 'ইনস্টল করার ২টি ধাপ' : '2-step install guide'}
          className="animate-lumen-enter mb-2.5 rounded-2xl border border-cyan-400/45 bg-[#0D1526]/98 p-3.5 shadow-[0_14px_38px_rgba(0,0,0,0.65),0_0_24px_rgba(6,182,212,0.2)] backdrop-blur-md"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-xs font-bold text-cyan-200">
              {isIOS
                ? isBn
                  ? 'iPhone / Safari — ২টি সহজ ধাপ'
                  : 'iPhone / Safari — 2 Quick Steps'
                : isBn
                  ? 'ব্রাউজার থেকে ইনস্টল করুন'
                  : 'Install from Your Browser'}
            </p>
            <button
              type="button"
              onClick={() => setShowStepTooltip(false)}
              aria-label={isBn ? 'নির্দেশনা বন্ধ করুন' : 'Close steps'}
              className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-2.5 space-y-2 text-xs text-slate-200">
            {isIOS ? (
              <>
                <div className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#090d16]/90 px-3 py-2">
                  <Share className="h-4 w-4 shrink-0 text-cyan-300" />
                  <span>
                    {isBn ? (
                      <>
                        ১. নিচে <strong className="text-white">Share</strong> আইকনে ট্যাপ করুন
                      </>
                    ) : (
                      <>
                        1. Tap <strong className="text-white">Share</strong> in Safari toolbar
                      </>
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#090d16]/90 px-3 py-2">
                  <PlusSquare className="h-4 w-4 shrink-0 text-emerald-300" />
                  <span>
                    {isBn ? (
                      <>
                        ২. <strong className="text-white">Add to Home Screen</strong> ট্যাপ করুন
                      </>
                    ) : (
                      <>
                        2. Tap <strong className="text-white">Add to Home Screen</strong>
                      </>
                    )}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#090d16]/90 px-3 py-2">
                  <MoreVertical className="h-4 w-4 shrink-0 text-cyan-300" />
                  <span>
                    {isBn ? (
                      <>
                        ১. উপরের মেনু (<strong className="text-white">⋮</strong>) ট্যাপ করুন
                      </>
                    ) : (
                      <>
                        1. Tap browser menu (<strong className="text-white">⋮</strong>)
                      </>
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#090d16]/90 px-3 py-2">
                  <PlusSquare className="h-4 w-4 shrink-0 text-emerald-300" />
                  <span>
                    {isBn ? (
                      <>
                        ২. <strong className="text-white">Install app</strong> নির্বাচন করুন
                      </>
                    ) : (
                      <>
                        2. Tap <strong className="text-white">Install app</strong>
                      </>
                    )}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Main Mobile Bottom Install Bar */}
      <div className="flex items-center gap-2.5 rounded-2xl border border-cyan-400/45 bg-[#090d16]/96 p-3 shadow-[0_12px_36px_rgba(0,0,0,0.6),0_0_26px_rgba(6,182,212,0.18)] backdrop-blur-md">
        <LumenLogoMark className="h-10 w-10 shrink-0" />

        <div className="min-w-0 flex-1">
          <p className="font-display truncate text-sm font-bold text-slate-50">
            {isBn ? 'লুমেন অ্যাপ ইনস্টল করুন' : 'Install Lumen App'}
          </p>
          <p className="truncate text-[11px] text-slate-400">
            {isIOS
              ? isBn
                ? 'Share → Add to Home Screen'
                : 'Tap Share → Add to Home Screen'
              : isBn
                ? 'ফুল-স্ক্রিন খেলুন · কোনো APK সতর্কতা নেই'
                : 'Full-screen play · No APK warnings'}
          </p>
        </div>

        <button
          type="button"
          disabled={installing}
          onClick={handleInstallClick}
          className="flex min-h-10 shrink-0 items-center gap-1 rounded-xl bg-cyan-400 px-3 py-2 text-xs font-bold text-slate-950 shadow-[0_0_18px_rgba(6,182,212,0.45)] transition-transform duration-150 hover:bg-cyan-300 active:scale-[0.97] disabled:opacity-60 whitespace-nowrap"
        >
          <span>
            {installing
              ? isBn
                ? 'খুলছে...'
                : 'Opening...'
              : isBn
                ? 'ইনস্টল 📲'
                : 'Install App 📲'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label={isBn ? 'ব্যানার বন্ধ করুন' : 'Dismiss install banner'}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800/80 hover:text-slate-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
