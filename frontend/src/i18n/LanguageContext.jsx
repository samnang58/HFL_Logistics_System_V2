import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";

import { translations } from "./translations.js";

const LanguageContext = createContext(null);

export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "zh-CN", label: "简体中文" },
  { code: "km", label: "ភាសាខ្មែរ" },
];

const STORAGE_KEY = "hfl_language";

function isSupported(code) {
  return LANGUAGES.some(item => item.code === code);
}

function getInitialLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return isSupported(saved) ? saved : "en";
  } catch {
    return "en";
  }
}

export function LanguageProvider({ children }) {
  const [language, updateLanguage] = useState(
    getInitialLanguage
  );

  const setLanguage = useCallback((code) => {
    if (isSupported(code)) {
      updateLanguage(code);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;

    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Continue when browser storage is unavailable.
    }
  }, [language]);

  const t = useCallback((text) => {
    const dictionary = translations[language];

    return dictionary &&
      Object.prototype.hasOwnProperty.call(dictionary, text)
      ? dictionary[text]
      : text;
  }, [language]);

  return (
    <LanguageContext.Provider
      value={{ language, setLanguage, t }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error(
      "useLanguage requires LanguageProvider"
    );
  }

  return context;
}
