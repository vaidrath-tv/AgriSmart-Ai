import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { LanguageCode } from '../types';

const STORAGE_KEY = 'agrismart_preferred_language';

interface LanguageContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'kn',
  setLanguage: () => {},
});

function readStoredLanguage(): LanguageCode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'kn') return saved;
  } catch {
    // Ignore storage access errors
  }
  // Default language for first-time users: Kannada
  return 'kn';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>(readStoredLanguage);

  const setLanguage = useCallback((next: LanguageCode) => {
    setLanguageState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title =
      language === 'kn'
        ? 'AgriSmart AI — ಮೈಸೂರು ರೈತರಿಗಾಗಿ ಸ್ಮಾರ್ಟ್ ನೀರಾವರಿ ವೇದಿಕೆ'
        : 'AgriSmart AI — Smart Water Management for Small Farmers';
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
