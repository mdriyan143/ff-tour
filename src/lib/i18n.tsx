"use client";

import React, { useEffect, useState } from "react";
import { BN } from "./bn";

export type Lang = "bn" | "en";

// Read by t() while rendering. The provider sets it before its children render.
let current: Lang = "bn";

/** Text in the chosen language. The English sentence is the key. */
export function t(english: string): string {
  return current === "bn" ? BN[english] ?? english : english;
}

export const getLang = () => current;

export function toggleLang() {
  const next: Lang = current === "bn" ? "en" : "bn";
  try {
    localStorage.setItem("lang", next);
  } catch {}
  window.dispatchEvent(new CustomEvent("lang-change", { detail: next }));
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("bn");
  current = lang;

  useEffect(() => {
    try {
      if (localStorage.getItem("lang") === "en") setLang("en");
    } catch {}
    const onChange = (e: Event) => setLang((e as CustomEvent<Lang>).detail);
    window.addEventListener("lang-change", onChange);
    return () => window.removeEventListener("lang-change", onChange);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // A new key redraws every screen in the new language
  return (
    <div key={lang} className="contents">
      {children}
    </div>
  );
}
