import React, { createContext, useContext } from 'react';
import { Language } from '../types/game';

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => {},
});

export const LanguageProvider: React.FC<{
  lang: Language;
  setLang: (lang: Language) => void;
  children: React.ReactNode;
}> = ({ lang, setLang, children }) => (
  <LanguageContext.Provider value={{ lang, setLang }}>
    {children}
  </LanguageContext.Provider>
);

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
