import React from 'react';
import { useLanguage } from '../context/LanguageContext';

interface LanguageToggleProps {
  compact?: boolean;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({ compact = false }) => {
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`inline-flex shrink-0 items-center rounded-xl border border-slate-800/90 bg-[#0E1524]/95 p-1 ${
        compact ? 'h-11' : 'h-11'
      }`}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`flex h-full items-center justify-center rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
          lang === 'en'
            ? 'bg-cyan-400 text-slate-950'
            : 'text-slate-400 hover:text-slate-100'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('bn')}
        aria-pressed={lang === 'bn'}
        className={`flex h-full items-center justify-center rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
          lang === 'bn'
            ? 'bg-cyan-400 text-slate-950'
            : 'text-slate-400 hover:text-slate-100'
        }`}
      >
        বাংলা
      </button>
    </div>
  );
};
