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
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800/90 bg-[#070B13]/95 backdrop-blur-md"
    >
      <div className="mx-auto flex h-[60px] w-full max-w-6xl items-center justify-center px-3 sm:px-6">
        <AdSlot id="ad-banner-slot" slotName="bottom-banner" height={50} />
      </div>
    </aside>
  );
};
