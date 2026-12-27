"use client";

import { useCallback, useEffect, useState } from "react";

export type ThemeChoice = "light" | "dark" | "system";
const KEY = "subnex.theme";
const EVENT = "subnex-theme";

function systemDark() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function apply(choice: ThemeChoice, animate: boolean) {
  const root = document.documentElement;
  if (animate) {
    root.classList.add("theme-anim");
    window.setTimeout(() => root.classList.remove("theme-anim"), 400);
  }
  root.classList.toggle("dark", choice === "dark" || (choice === "system" && systemDark()));
}

function read(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY);
    return v === "dark" || v === "system" ? v : "light";
  } catch {
    return "light";
  }
}

/** The saved theme choice, whether dark is showing now, and a setter shared by every caller. */
export function useTheme() {
  const [choice, setChoice] = useState<ThemeChoice>("light");
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const sync = () => {
      setChoice(read());
      setDark(document.documentElement.classList.contains("dark"));
    };
    sync();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystem = () => {
      if (read() === "system") {
        apply("system", true);
        sync();
      }
    };
    window.addEventListener(EVENT, sync);
    mq.addEventListener("change", onSystem);
    return () => {
      window.removeEventListener(EVENT, sync);
      mq.removeEventListener("change", onSystem);
    };
  }, []);

  const set = useCallback((c: ThemeChoice) => {
    try {
      localStorage.setItem(KEY, c);
    } catch {}
    apply(c, true);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { choice, dark, setTheme: set };
}
