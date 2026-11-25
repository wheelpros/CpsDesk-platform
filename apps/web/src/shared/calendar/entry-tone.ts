import type { CalendarEntry } from "./calendar-entry";

/** Open and done phases in amber and green, or every entry in the agency's colour. */
export type EntryTone = "status" | "brand";

export function entryTone(tone: EntryTone, entry: CalendarEntry): string {
  if (entry.kind === "meeting")
    return entry.done ? "bg-success-soft text-success" : "bg-warn-soft text-warn";
  if (tone === "brand") return "bg-brand-soft text-ink";
  return entry.done ? "bg-success-soft text-success" : "bg-warn-soft text-warn";
}

export function dotTone(tone: EntryTone, entry: CalendarEntry): string {
  if (entry.kind === "meeting") return entry.done ? "bg-success" : "bg-warn";
  if (tone === "brand") return "bg-brand";
  return entry.done ? "bg-success" : "bg-warn";
}
