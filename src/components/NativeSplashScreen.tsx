import React, { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { LumenLogoMark } from './BrandMark';

interface NativeSplashScreenProps {
  onComplete: () => void;
}

/**
 * Instant, zero-network native app launch splash screen while local game engines
 * and offline bilingual exam banks initialize.
 */
export const NativeSplashScreen: React.FC<NativeSplashScreenProps> = ({ onComplete }) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const fadeDelay = prefersReducedMotion ? 160 : 680;
    const doneDelay = prefersReducedMotion ? 260 : 920;

    const fadeTimer = window.setTimeout(() => setFadingOut(true), fadeDelay);
    const doneTimer = window.setTimeout(() => onComplete(), doneDelay);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div
      role="presentation"
      onClick={() => {
        setFadingOut(true);
        window.setTimeout(onComplete, 120);
      }}
      className={`fixed inset-0 z-[100] flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#080C14] px-6 transition-opacity duration-200 pt-safe pb-safe ${
        fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, var(--lumen-theme-glow, rgba(34,211,238,0.16)), transparent 54%)',
        }}
      />

      <div className="animate-lumen-splash-emblem relative flex flex-col items-center text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-cyan-400/40 bg-[#0E1626] shadow-[0_18px_48px_rgba(6,182,212,0.22)]">
          <LumenLogoMark className="h-12 w-12" />
        </div>

        <h1 className="font-display mt-5 text-3xl font-extrabold tracking-tight text-slate-50">
          LUMEN
        </h1>
        <p className="mt-1.5 text-xs font-medium text-slate-400">
          {isBn
            ? 'ব্রেইন ট্রেনিং · ১ বনাম ১ অ্যারেনা · পরীক্ষার প্রস্তুতি'
            : 'Brain Training · 1v1 Arena · Exam Prep'}
        </p>

        <div className="mt-7 h-1 w-32 overflow-hidden rounded-full bg-slate-800/90">
          <div className="animate-lumen-splash-bar h-full w-full origin-left rounded-full bg-cyan-400" />
        </div>
      </div>
    </div>
  );
};
