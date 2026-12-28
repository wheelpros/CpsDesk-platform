import type { DemoCounter } from "@cpsdesk/contracts";

/** The first match counts, so a page inside another comes before it. */
const COUNTERS: readonly [page: RegExp, counter: DemoCounter][] = [
  [/^\/projects\/(?!new(\/|$))[^/]+/, "phases"],
  [/^\/projects/, "projects"],
  [/^\/clients/, "clients"],
  [/^\/content/, "content"],
  [/^\/messages/, "messages"],
  [/^\/appointments/, "meetings"],
  [/^\/notifications/, "announcements"],
  [/^\/forms/, "forms"],
  [/^\/inquiries/, "inquiries"],
  [/^\/activity-reports\/(?!(new|request|templates)(\/|$))[^/]+/, "activities"],
  [/^\/activity-reports/, "reports"],
];

const LOOK_ONLY = /^\/(files|settings|profile|connected-apps|tracking)(\/|$)/;

/** What the visitor's additions and deletions on this page count as, or that they can only look. */
export function pageAllowance(pathname: string): DemoCounter | "look-only" | null {
  if (LOOK_ONLY.test(pathname)) return "look-only";
  return COUNTERS.find(([page]) => page.test(pathname))?.[1] ?? null;
}
