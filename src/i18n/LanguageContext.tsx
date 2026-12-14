import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { en } from './en';
import { ur } from './ur';
import { urLatn } from './urLatn';
import {
  SUPPORTED_LANGUAGES,
  SupportedLanguage,
  TextDirection,
  TranslationDictionary,
} from './types';

export const LANGUAGE_STORAGE_KEY = 'sbkhush_lang';

const DICTIONARIES: Record<SupportedLanguage, TranslationDictionary> = {
  en,
  ur,
  'ur-Latn': urLatn,
};

export function isSupportedLanguage(value: unknown): value is SupportedLanguage {
  return value === 'en' || value === 'ur' || value === 'ur-Latn';
}

export function getDirectionForLanguage(lang: SupportedLanguage): TextDirection {
  return lang === 'ur' ? 'rtl' : 'ltr';
}

export function getDictionaryForLanguage(lang: SupportedLanguage): TranslationDictionary {
  return DICTIONARIES[lang] || en;
}

function getNestedValue(obj: Record<string, any>, key: string): string | undefined {
  const parts = key.split('.');
  let cur: any = obj;
  for (const part of parts) {
    if (cur && typeof cur === 'object' && part in cur) {
      cur = cur[part];
    } else {
      return undefined;
    }
  }
  return typeof cur === 'string' ? cur : undefined;
}

export function translateKey(
  lang: SupportedLanguage,
  key: string,
  vars?: Record<string, string | number>,
  fallbackText?: string
): string {
  const dict = getDictionaryForLanguage(lang);
  let resolved = getNestedValue(dict as unknown as Record<string, any>, key);
  if (resolved === undefined) {
    if (typeof import.meta !== 'undefined' && (import.meta as any).env?.DEV) {
      console.warn(`[i18n] Missing translation key "${key}" for locale "${lang}"`);
    }
    resolved = getNestedValue(en as unknown as Record<string, any>, key);
  }
  if (resolved === undefined) {
    resolved = fallbackText ?? key;
  }
  if (vars) {
    for (const [varName, varVal] of Object.entries(vars)) {
      resolved = resolved.replace(new RegExp(`\\{${varName}\\}`, 'g'), String(varVal));
    }
  }
  return resolved;
}

function readInitialLanguage(): SupportedLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isSupportedLanguage(stored)) return stored;
  } catch {
    // ignore storage restriction
  }
  return 'en';
}

interface LanguageContextValue {
  language: SupportedLanguage;
  dir: TextDirection;
  isRtl: boolean;
  dictionary: TranslationDictionary;
  setLanguage: (lang: SupportedLanguage) => void;
  t: (key: string, vars?: Record<string, string | number>, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  dir: 'ltr',
  isRtl: false,
  dictionary: en,
  setLanguage: () => {},
  t: (key, vars, fallback) => translateKey('en', key, vars, fallback),
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(readInitialLanguage);
  const dir = getDirectionForLanguage(language);
  const isRtl = dir === 'rtl';

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
      document.documentElement.dir = dir;
    }
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
      }
    } catch {
      // ignore storage error
    }
  }, [language, dir]);

  const setLanguage = useCallback((nextLang: SupportedLanguage) => {
    if (!isSupportedLanguage(nextLang)) return;
    setLanguageState(nextLang);
    const uid = auth.currentUser?.uid;
    if (uid) {
      setDoc(
        doc(db, 'users', uid),
        { preferredLanguage: nextLang, updatedAt: new Date().toISOString() },
        { merge: true }
      ).catch(() => {
        // Silent best-effort preference sync
      });
    }
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>, fallback?: string) =>
      translateKey(language, key, vars, fallback),
    [language]
  );

  const dictionary = useMemo(() => getDictionaryForLanguage(language), [language]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      dir,
      isRtl,
      dictionary,
      setLanguage,
      t,
    }),
    [language, dir, isRtl, dictionary, setLanguage, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => useContext(LanguageContext);

export { SUPPORTED_LANGUAGES };
