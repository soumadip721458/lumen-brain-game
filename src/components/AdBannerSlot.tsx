import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { AdSlot, hasConfiguredBannerAd } from './AdSlot';

/**
 * Fixed, non-intrusive bottom ad banner wrapper (60px height).
 * Stays hidden until a real ad script is configured in AdSlot.tsx, then mounts
 * #ad-banner-slot with fixed dimensions to prevent layout shift.
 */
export const AdBannerSlot: React.FC = () => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  if (!hasConfiguredBannerAd()) {
    return <AdSlot id="ad-banner-slot" slotName="bottom-banner" height={50} />;
  }

  return (
    <aside
      aria-label={isBn ? 'বিজ্ঞাপন ব্যানার' : 'Advertisement banner'}
      className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] z-30 border-t border-slate-800/90 bg-[#070B13]/95 backdrop-blur-md"
    >
      <div className="mx-auto flex h-[64px] w-full max-w-6xl flex-col items-center justify-center gap-0.5 px-1 sm:h-[60px] sm:flex-row sm:px-6">
        <span className="text-[9px] leading-none font-semibold uppercase tracking-wider text-slate-500 sm:hidden">
          {isBn ? 'বিজ্ঞাপন' : 'Advertisement'}
        </span>
        <AdSlot id="ad-banner-slot" slotName="bottom-banner" height={50} />
      </div>
    </aside>
  );
};
