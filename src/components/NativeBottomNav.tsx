import React from 'react';
import { Brain, GraduationCap, Swords, User } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { soundEngine } from '../utils/sound';

export type NativeNavTab = 'home' | 'battle' | 'exams' | 'profile';

interface NativeBottomNavProps {
  activeTab: NativeNavTab;
  onSelectTab: (tab: NativeNavTab) => void;
}

/**
 * Fixed native Android-style bottom navigation bar with safe-area padding
 * and >=44px ergonomic thumb-zone targets.
 */
export const NativeBottomNav: React.FC<NativeBottomNavProps> = ({ activeTab, onSelectTab }) => {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';

  const items: Array<{
    id: NativeNavTab;
    labelEn: string;
    labelBn: string;
    Icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'home', labelEn: 'Drills', labelBn: 'হোম', Icon: Brain },
    { id: 'battle', labelEn: '1v1 Battle', labelBn: '১ বনাম ১', Icon: Swords },
    { id: 'exams', labelEn: 'Exams', labelBn: 'পরীক্ষা', Icon: GraduationCap },
    { id: 'profile', labelEn: 'Profile', labelBn: 'প্রোফাইল', Icon: User },
  ];

  return (
    <nav
      aria-label={isBn ? 'অ্যাপ নেভিগেশন' : 'App navigation'}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800/90 bg-[#0A101C]/95 backdrop-blur-md pb-safe"
    >
      <div className="mx-auto grid h-16 max-w-2xl grid-cols-4 items-center px-2">
        {items.map(({ id, labelEn, labelBn, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (activeTab !== id) {
                  soundEngine.playTap();
                  onSelectTab(id);
                } else {
                  soundEngine.vibrate(15);
                }
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex h-14 flex-col items-center justify-center gap-1 rounded-xl transition-colors whitespace-nowrap ${
                isActive ? 'text-cyan-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 h-0.5 w-8 rounded-full bg-cyan-400"
                />
              )}
              <Icon className="h-5 w-5 shrink-0" />
              <span className="text-[11px] font-semibold leading-none tracking-tight">
                {isBn ? labelBn : labelEn}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
