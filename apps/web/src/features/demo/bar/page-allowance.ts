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
  [/^\/documents(\/contracts|\?.*\btab=contracts)/, "contracts"],
  [/^\/inquiries/, "inquiries"],
  [/^\/activity-reports\/(?!(new|request|templates)(\/|$))[^/]+/, "activities"],
  [/^\/activity-reports/, "reports"],
];

const LOOK_ONLY = /^\/(documents|settings|profile|connected-apps|tracking)([/?]|$)/;

/** What the visitor's additions and deletions at this address count as, or that they can only look. */
export function pageAllowance(address: string): DemoCounter | "look-only" | null {
  const counter = COUNTERS.find(([page]) => page.test(address))?.[1];
  return counter ?? (LOOK_ONLY.test(address) ? "look-only" : null);
}
