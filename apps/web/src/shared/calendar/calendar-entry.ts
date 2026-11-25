export interface CalendarEntry {
  id: string;
  title: string;
  date: string;
  done: boolean;
  /** Not visible to the client yet: drawn with a dashed edge. */
  pending?: boolean;
  /** Shown before the title, as 14:30. */
  time?: string | null;
  /** How long it lasts, when it has a length. */
  minutes?: number;
  /** A meeting keeps its own colours on any calendar: green once confirmed, amber and dashed while it waits. */
  kind?: "meeting";
}
