import { createContext } from "react";

export const LANGUAGE_STORAGE_KEY = "everwedding_language";

export const SUPPORTED_LANGUAGES = Object.freeze({
  VI: "vi",
  EN: "en",
});

export const LANGUAGE_OPTIONS = Object.freeze([
  { code: "vi", label: "Tiếng Việt", shortLabel: "VI" },
  { code: "en", label: "English", shortLabel: "EN" },
]);

export const LanguageContext = createContext(null);
