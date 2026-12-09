import { AUDIT_ACTIONS, isAuditAction, type AuditChange } from "@cpsdesk/contracts";

type Values = Record<string, unknown> | null;

const asValues = (value: unknown): Values =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * The values Tracking shows for one event: only the fields its catalogue
 * entry lists, and on an edit only those that changed. People stay as ids
 * here; the service swaps in their names.
 */
export function changesOf(action: string, before: unknown, after: unknown): AuditChange[] {
  if (!isAuditAction(action)) return [];
  const was = asValues(before);
  const is = asValues(after);
  return Object.entries(AUDIT_ACTIONS[action].fields)
    .filter(([field]) => (was && field in was) || (is && field in is))
    .filter(([field]) => !(was && is) || !same(was[field], is[field]))
    .map(([field, kind]) => ({
      field,
      kind,
      before: was?.[field] ?? null,
      after: is?.[field] ?? null,
    }));
}

/** Every user id a page of changes mentions, to look their names up once. */
export function peopleIn(changes: AuditChange[]): string[] {
  const ids = changes.flatMap((change) => {
    if (change.kind.kind === "person") return [change.before, change.after];
    if (change.kind.kind === "people") return [change.before, change.after].flat();
    return [];
  });
  return [...new Set(ids.filter((id): id is string => typeof id === "string"))];
}

/** The same changes with user ids replaced by names; someone since removed has none. */
export function withNames(changes: AuditChange[], names: ReadonlyMap<string, string>) {
  const name = (id: unknown) => (typeof id === "string" ? (names.get(id) ?? null) : null);
  const namesOf = (ids: unknown) => (Array.isArray(ids) ? ids.map(name) : null);
  return changes.map((change) => {
    if (change.kind.kind === "person")
      return { ...change, before: name(change.before), after: name(change.after) };
    if (change.kind.kind === "people")
      return { ...change, before: namesOf(change.before), after: namesOf(change.after) };
    return change;
  });
}
