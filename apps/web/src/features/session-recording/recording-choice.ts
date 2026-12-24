import { useSyncExternalStore } from "react";

/*
 * Whether this browser may be recorded. Nothing is recorded until someone says
 * yes. Kept per browser, not per account, like the cookies the choice is about.
 */

const CHOICES = ["allowed", "declined"] as const;
export type RecordingChoice = (typeof CHOICES)[number];

const STORAGE_KEY = "cpsdesk.session-recording";

export function parseChoice(value: unknown): RecordingChoice | null {
  return CHOICES.includes(value as RecordingChoice) ? (value as RecordingChoice) : null;
}

function readChoice(): RecordingChoice | null {
  try {
    return parseChoice(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

let current = readChoice();
const listeners = new Set<() => void>();

export function saveChoice(choice: RecordingChoice) {
  current = choice;
  try {
    localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Storage blocked: the choice lasts for this visit only.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The answer given in this browser, or null before there is one. */
export function useRecordingChoice(): RecordingChoice | null {
  return useSyncExternalStore(subscribe, () => current);
}
