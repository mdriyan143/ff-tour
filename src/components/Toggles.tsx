"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { getLang, t, toggleLang } from "@/lib/i18n";

const buttonClass =
  "flex h-9 min-w-8 shrink-0 items-center justify-center rounded-lg px-1.5 text-xs font-bold text-slate-200 md:border md:border-obsidian-700";

/** Language and dark/light buttons for the top bar. */
export function Toggles() {
  const [light, setLight] = useState(false);
  useEffect(() => setLight(document.documentElement.classList.contains("light")), []);

  const toggleTheme = () => {
    const next = !light;
    document.documentElement.classList.toggle("light", next);
    try {
      localStorage.setItem("theme", next ? "light" : "dark");
    } catch {}
    // The top bar is drawn twice (phone and desktop), so tell the other copy
    window.dispatchEvent(new Event("theme-change"));
  };
  useEffect(() => {
    const sync = () => setLight(document.documentElement.classList.contains("light"));
    window.addEventListener("theme-change", sync);
    return () => window.removeEventListener("theme-change", sync);
  }, []);

  return (
    <>
      <button type="button" onClick={toggleLang} aria-label={t("Change language")} className={buttonClass}>
        {getLang() === "bn" ? "EN" : "বাং"}
      </button>
      <button type="button" onClick={toggleTheme} aria-label={light ? t("Dark mode") : t("Light mode")} className={buttonClass}>
        {light ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
      </button>
    </>
  );
}
