"use client";

import { useSyncExternalStore } from "react";

const EVENT = "preferenceschange";

type Preference = { attribute: string; storage: string };

const THEME: Preference = { attribute: "data-theme", storage: "theme" };
const LETTER: Preference = { attribute: "data-letter", storage: "letter" };

const THEMES = [
  { value: "light", label: "Claro" },
  { value: "dark", label: "Oscuro" },
  { value: null, label: "Sistema" },
];

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

function usePreference({ attribute, storage }: Preference) {
  const value = useSyncExternalStore(
    subscribe,
    () => document.documentElement.getAttribute(attribute),
    () => null,
  );
  function set(next: string | null) {
    if (next === null) {
      document.documentElement.removeAttribute(attribute);
      localStorage.removeItem(storage);
    } else {
      document.documentElement.setAttribute(attribute, next);
      localStorage.setItem(storage, next);
    }
    window.dispatchEvent(new Event(EVENT));
  }
  return [value, set] as const;
}

export function LetterToggle({ className = "" }: { className?: string }) {
  const [letter, setLetter] = usePreference(LETTER);
  const big = letter === "big";
  return (
    <button type="button" onClick={() => setLetter(big ? null : "big")} className={className}>
      {big ? "Letra normal" : "Letra más grande"}
    </button>
  );
}

export function ThemeChoice() {
  const [theme, setTheme] = usePreference(THEME);
  return (
    <div role="radiogroup" aria-label="Colores de la pantalla" className="seg w-full !flex-nowrap text-sm">
      {THEMES.map((option) => (
        <button
          key={option.label}
          type="button"
          role="radio"
          aria-checked={theme === option.value}
          onClick={() => setTheme(option.value)}
          className="flex-1 !px-1"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
