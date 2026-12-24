import { z } from "zod";
import type { Schedule } from "./schedule";

/* The rules posts and phases share, with the reader's own messages. */

const isWebLink = (value: string) => {
  if (!value.trim()) return true;
  try {
    return ["http:", "https:"].includes(new URL(value.trim()).protocol);
  } catch {
    return false;
  }
};

/** A web address, or nothing. */
export const linkField = (maxLength: number) =>
  z.string().max(maxLength, "shared.tooLong").refine(isWebLink, "workForm.linkInvalid");

/** Counts what the reader sees, the way the editor and the API do. */
export const richTextLength = (html: string) =>
  [...(new DOMParser().parseFromString(html, "text/html").body.textContent ?? "").trim()].length;

/**
 * What is wrong with the picked date and time. What was already saved passes:
 * its day may be long gone, and older phases have no time.
 */
export function scheduleProblems(
  { date, time }: Schedule,
  { today, saved }: { today: string; saved?: Schedule },
): Partial<Record<keyof Schedule, string>> {
  if (!date) return {};
  const isSameDay = date === saved?.date;
  return {
    ...(date < today && !isSameDay && { date: "workForm.pastDate" }),
    ...(!time && !(isSameDay && !saved.time) && { time: "workForm.timeRequired" }),
  };
}
