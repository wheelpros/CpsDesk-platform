import type { AssignmentStatus } from "@cpsdesk/contracts";

/*
 * Each status's chart colour, as whole class names so Tailwind finds them:
 * a key dot, and the ring round a person's photo. The status ring draws in
 * SVG, so it takes the token itself.
 */

export const STATUSES: readonly AssignmentStatus[] = ["todo", "in_progress", "done"];

export const STATUS_DOT: Record<AssignmentStatus, string> = {
  todo: "bg-chart-new",
  in_progress: "bg-chart-progress",
  done: "bg-chart-done",
};

export const STATUS_COLOUR: Record<AssignmentStatus, string> = {
  todo: "var(--chart-new)",
  in_progress: "var(--chart-progress)",
  done: "var(--chart-done)",
};

export const STATUS_RING: Record<AssignmentStatus, string> = {
  todo: "ring-chart-new",
  in_progress: "ring-chart-progress",
  done: "ring-chart-done",
};

export const STATUS_BADGE = { todo: "neutral", in_progress: "warn", done: "success" } as const;
