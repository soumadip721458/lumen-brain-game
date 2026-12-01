import React, { useEffect, useRef, useState } from 'react';
import { MoreVertical, PlusSquare, Share, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { soundEngine } from '../utils/sound';

/**
 * Sleek glowing "Install App 📲" button in the top header.
 * - Hides automatically when already running as an installed standalone PWA.
 * - Triggers native `beforeinstallprompt` on Android/Chromium/Desktop browsers.
 * - Shows a crisp 2-step "Tap Share -> Add to Home Screen" tooltip for iPhone/Safari users
 *   (and a clean browser-menu guide if `beforeinstallprompt` is not active yet).
 */
export const PWAInstallHeaderButton: React.FC = () => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const { isInstallable, isInstalled, isStandaloneApp, isIOS, install } = usePWAInstall();

  const [installing, setInstalling] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showTooltip) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowTooltip(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowTooltip(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showTooltip]);

  if (isInstalled || isStandaloneApp) {
    return null;
  }

  const handleClick = async () => {
    soundEngine.playTap();
    if (isInstallable) {
      setShowTooltip(false);
      setInstalling(true);
      const accepted = await install();
      setInstalling(false);
      if (accepted) {
        soundEngine.playLevelUp();
      }
      return;
    }

    setShowTooltip((prev) => !prev);
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        disabled={installing}
        onClick={handleClick}
        aria-expanded={showTooltip}
        aria-label={isBn ? 'লুমেন অ্যাপ ইনস্টল করুন' : 'Install Lumen App'}
        className="flex h-11 items-center gap-1.5 rounded-xl border border-cyan-400/65 bg-gradient-to-r from-cyan-500/20 via-cyan-400/15 to-teal-400/20 px-3.5 text-xs font-bold text-cyan-100 shadow-[0_0_20px_rgba(6,182,212,0.32)] transition-all duration-150 hover:border-cyan-300 hover:bg-cyan-400/25 hover:text-white hover:shadow-[0_0_28px_rgba(6,182,212,0.5)] active:scale-[0.97] disabled:opacity-60 whitespace-nowrap shrink-0"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_#22d3ee] animate-pulse" />
        <span>
          {installing
            ? isBn
              ? 'খুলছে...'
              : 'Opening...'
            : isBn
              ? 'অ্যাপ ইনস্টল 📲'
              : 'Install App 📲'}
        </span>
      </button>

      {showTooltip && (
        <div
          role="dialog"
          aria-label={
            isIOS
              ? isBn
                ? 'iPhone ইনস্টল নির্দেশনা'
                : 'iPhone install steps'
              : isBn
                ? 'অ্যাপ ইনস্টল নির্দেশনা'
                : 'App install steps'
          }
          className="animate-lumen-enter fixed top-20 right-4 left-4 z-50 mx-auto max-w-xs rounded-2xl border border-cyan-400/40 bg-[#0D1526]/98 p-4 text-left shadow-[0_18px_45px_rgba(0,0,0,0.65),0_0_24px_rgba(6,182,212,0.18)] backdrop-blur-md sm:absolute sm:top-[calc(100%+10px)] sm:right-0 sm:left-auto sm:mx-0 sm:w-80"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-display text-sm font-bold text-slate-50">
                {isIOS
                  ? isBn
                    ? 'iPhone / Safari-এ ইনস্টল করুন'
                    : 'Install on iPhone / Safari'
                  : isBn
                    ? 'হোম স্ক্রিনে লুমেন ইনস্টল করুন'
                    : 'Install Lumen App'}
              </p>
              <p className="mt-0.5 text-[11px] text-cyan-300/90">
                {isBn
                  ? 'সরাসরি ব্রাউজার থেকে · কোনো APK সতর্কতা নেই'
                  : 'Direct browser install · No APK warnings'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTooltip(false)}
              aria-label={isBn ? 'বন্ধ করুন' : 'Close tooltip'}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <ol className="mt-3 space-y-2 text-xs text-slate-300">
            {isIOS ? (
              <>
                <li className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-[#090d16]/90 p-2.5">
                  <Share className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                  <span>
                    {isBn ? (
                      <>
                        ১. Safari-এর নিচে <strong className="text-white">Share</strong> আইকনে ট্যাপ
                        করুন
                      </>
                    ) : (
                      <>
                        1. Tap <strong className="text-white">Share</strong> in Safari&apos;s
                        toolbar
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-[#090d16]/90 p-2.5">
                  <PlusSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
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
                </li>
              </>
            ) : (
              <>
                <li className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-[#090d16]/90 p-2.5">
                  <MoreVertical className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                  <span>
                    {isBn ? (
                      <>
                        ১. ব্রাউজার মেনু (<strong className="text-white">⋮</strong>) বা অ্যাড্রেস
                        বারের ইনস্টল আইকনে ট্যাপ করুন
                      </>
                    ) : (
                      <>
                        1. Tap browser menu (<strong className="text-white">⋮</strong>) or address
                        bar install icon
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-[#090d16]/90 p-2.5">
                  <PlusSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                  <span>
                    {isBn ? (
                      <>
                        ২. <strong className="text-white">Install app</strong> বা{' '}
                        <strong className="text-white">Add to Home Screen</strong> চাপুন
                      </>
                    ) : (
                      <>
                        2. Tap <strong className="text-white">Install app</strong> or{' '}
                        <strong className="text-white">Add to Home Screen</strong>
                      </>
                    )}
                  </span>
                </li>
              </>
            )}
          </ol>
        </div>
      )}
    </div>
  );
};
