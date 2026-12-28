import type { DemoCounter } from "@cpsdesk/contracts";
import { ADDS, DELETES, OPEN, UNCOUNTED } from "./approved-actions";
import { REFUSED } from "./refused-actions";

/** Which of a copy's two counts a change goes on. */
type DemoCount = "added" | "deleted";

export interface CountedDemoChange {
  count: DemoCount;
  counter: DemoCounter;
}

export type DemoRule =
  | { kind: "open" }
  | { kind: "allowed" }
  | ({ kind: "counted" } & CountedDemoChange)
  | { kind: "refused" };

const counted = (count: DemoCount, actions: Record<DemoCounter, readonly string[]>) =>
  Object.entries(actions).flatMap(([counter, routes]) =>
    routes.map((route): [string, DemoRule] => [
      route,
      { kind: "counted", count, counter: counter as DemoCounter },
    ]),
  );

const RULES = new Map<string, DemoRule>([
  ...OPEN.map((route): [string, DemoRule] => [route, { kind: "open" }]),
  ...UNCOUNTED.map((route): [string, DemoRule] => [route, { kind: "allowed" }]),
  ...counted("added", ADDS),
  ...counted("deleted", DELETES),
  ...REFUSED.map((route): [string, DemoRule] => [route, { kind: "refused" }]),
]);

const READS = new Set(["GET", "HEAD"]);

/**
 * What a copy does with a request. A route on no list is one nobody has
 * decided about: reading is allowed to whoever is signed in, a change is not.
 */
export function ruleFor(method: string, route: string | undefined, isSignedIn: boolean): DemoRule {
  const isRead = READS.has(method);
  const rule = RULES.get(`${isRead ? "GET" : method} ${route}`);
  if (rule) return rule;
  return { kind: isRead && isSignedIn ? "allowed" : "refused" };
}
