import { useContext } from "react";
import {
  LanguageContext,
  SUPPORTED_LANGUAGES,
} from "../context/languageContextObject";

const FALLBACK_CONTEXT = {
  language: SUPPORTED_LANGUAGES.VI,
  setLanguage: () => {},
  toggleLanguage: () => {},
  isVietnamese: true,
  isEnglish: false,
  t: (viText) => viText,
};

export function useLanguage() {
  return useContext(LanguageContext) || FALLBACK_CONTEXT;
}

export default useLanguage;
