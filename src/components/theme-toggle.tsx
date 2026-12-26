"use client";

import { useSyncExternalStore } from "react";

type Theme = "system" | "light" | "dark";

const THEME_EVENT = "themechange";

const OPTIONS: { value: Theme; label: string; icon: string }[] = [
  { value: "light", label: "Claro", icon: "☀" },
  { value: "dark", label: "Oscuro", icon: "☾" },
  { value: "system", label: "Sistema", icon: "◐" },
];

function subscribe(onChange: () => void) {
  window.addEventListener(THEME_EVENT, onChange);
  return () => window.removeEventListener(THEME_EVENT, onChange);
}

function getTheme(): Theme {
  const current = document.documentElement.getAttribute("data-theme");
  return current === "light" || current === "dark" ? current : "system";
}

function applyTheme(next: Theme) {
  const root = document.documentElement;
  if (next === "system") {
    root.removeAttribute("data-theme");
    localStorage.removeItem("theme");
  } else {
    root.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function ThemeToggle() {
  const theme = useSyncExternalStore<Theme>(subscribe, getTheme, () => "system");

  return (
    <div
      role="radiogroup"
      aria-label="Tema de la interfaz"
      className="app-card-muted flex items-center gap-0.5 rounded-full border p-0.5"
    >
      {OPTIONS.map((option) => {
        const active = theme === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={option.label}
            onClick={() => applyTheme(option.value)}
            className={`btn size-8 rounded-full text-sm ${
              active ? "btn-primary" : "btn-ghost"
            }`}
          >
            <span aria-hidden="true">{option.icon}</span>
            <span className="sr-only">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
