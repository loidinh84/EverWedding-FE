import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LANGUAGE_STORAGE_KEY,
  LanguageContext,
  SUPPORTED_LANGUAGES,
} from "./languageContextObject";

function normalizeLanguage(value) {
  return value === SUPPORTED_LANGUAGES.EN
    ? SUPPORTED_LANGUAGES.EN
    : SUPPORTED_LANGUAGES.VI;
}

function getInitialLanguage() {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored) return normalizeLanguage(stored);
  } catch {
    // Ignore storage access failures in private browsing modes
  }
  return SUPPORTED_LANGUAGES.VI;
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(getInitialLanguage);

  const setLanguage = useCallback((nextLang) => {
    const normalized = normalizeLanguage(nextLang);
    setLanguageState(normalized);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next =
        prev === SUPPORTED_LANGUAGES.VI
          ? SUPPORTED_LANGUAGES.EN
          : SUPPORTED_LANGUAGES.VI;
      try {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === LANGUAGE_STORAGE_KEY) {
        setLanguageState(normalizeLanguage(event.newValue));
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const t = useCallback(
    (viText, enText) => (language === SUPPORTED_LANGUAGES.EN ? enText : viText),
    [language]
  );

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      toggleLanguage,
      isVietnamese: language === SUPPORTED_LANGUAGES.VI,
      isEnglish: language === SUPPORTED_LANGUAGES.EN,
      t,
    }),
    [language, setLanguage, toggleLanguage, t]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export default LanguageProvider;
