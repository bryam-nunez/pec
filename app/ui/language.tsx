"use client";

import { createContext, useContext, useState, useEffect, type ReactNode, type JSX } from "react";

export type Language = "en" | "es";
type Preference = {
  language: Language;
  toggle: () => void;
  t: (english: string, spanish: string) => string;
};
const key = "pec.language";
export function translate(language: Language, english: string, spanish: string): string {
  return language === "es" ? spanish : english;
}
function english(en: string, _es: string): string {
  return en;
}
function spanish(_en: string, es: string): string {
  return es;
}
const Locale = createContext<Preference>({ language: "en", t: english, toggle: () => undefined });
export function useLanguage(): Preference {
  return useContext(Locale);
}
export function LanguageProvider({ children }: { children: ReactNode }): JSX.Element {
  const [language, setLanguage] = useState<Language>("en");
  useEffect(() => {
    try {
      if (localStorage.getItem(key) === "es") setLanguage("es");
    } catch {
      /* The preference still works in memory. */
    }
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = translate(
      language,
      "PEC · Rail control center",
      "PEC · Centro de control ferroviario",
    );
  }, [language]);
  function toggle(): void {
    const next = language === "en" ? "es" : "en";
    setLanguage(next);
    try {
      localStorage.setItem(key, next);
    } catch {
      /* Storage is optional in private windows. */
    }
  }
  return (
    <Locale.Provider value={{ language, t: language === "en" ? english : spanish, toggle }}>
      {children}
    </Locale.Provider>
  );
}
