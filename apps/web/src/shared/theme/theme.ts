import { useSyncExternalStore } from "react";
import { runViewTransition, type Point } from "./view-transition";

/*
 * Light, Dark, or System (follow the device). The choice lives in browser
 * storage; the resolved theme is the .dark class on <html>, which styles/tokens.css
 * reads. public/theme-init.js applies the same rule before the first paint.
 */

const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];

const STORAGE_KEY = "cpsdesk.theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

export function parseTheme(value: unknown): Theme {
  return THEMES.includes(value as Theme) ? (value as Theme) : "system";
}

function readTheme(): Theme {
  try {
    return parseTheme(localStorage.getItem(STORAGE_KEY));
  } catch {
    return "system";
  }
}

/** Whether a choice comes out dark on a device with this preference. */
export function isDark(theme: Theme, devicePrefersDark: boolean): boolean {
  return theme === "dark" || (theme === "system" && devicePrefersDark);
}

let current: Theme = readTheme();
const listeners = new Set<() => void>();

function paint() {
  const dark = isDark(current, window.matchMedia(DARK_QUERY).matches);
  document.documentElement.classList.toggle("dark", dark);
  listeners.forEach((listener) => listener());
}

/** Applies a choice at once and remembers it for the next visit. */
export function setTheme(theme: Theme) {
  current = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage blocked: the choice lasts for this visit only.
  }
  paint();
}

/**
 * A pick from a theme control: reveals the new theme in a circle growing from
 * the control when the page actually changes, and applies it quietly when it
 * doesn't (Dark to System on a dark device).
 */
export function switchTheme(theme: Theme, origin?: Point) {
  const changes =
    isDark(theme, window.matchMedia(DARK_QUERY).matches) !==
    document.documentElement.classList.contains("dark");
  if (!changes) return setTheme(theme);
  runViewTransition(() => setTheme(theme), { kind: "theme", origin });
}

/** Keeps System in step with the device, and the page with the stored choice. */
export function startTheme() {
  current = readTheme();
  paint();
  window.matchMedia(DARK_QUERY).addEventListener("change", paint);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The person's choice: light, dark or system. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, () => current);
}

/** Whether the page is dark right now, whatever the reason. */
export function useIsDark(): boolean {
  return useSyncExternalStore(subscribe, () => document.documentElement.classList.contains("dark"));
}
