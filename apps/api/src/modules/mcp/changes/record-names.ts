import type { z } from "zod";

/** What each record or permission in a summary is called, by its ID or key. */
export type RecordNames = Readonly<Record<string, string>>;

/** Facts about an existing record that its title alone leaves out, such as who a meeting is with. */
export type RecordFacts = Readonly<Record<string, z.core.util.JSONType>>;

// Only targets every plan checks for access. A caller's own question IDs must never look up a name.
const LOOKED_UP = new Set([
  "clientId",
  "clientAccountId",
  "projectId",
  "managerId",
  "memberIds",
  "userId",
  "ownerUserId",
  "recipientId",
  "recipientIds",
  "reviewerIds",
]);

export const isNamedField = (field: string) => /^ids?$|Ids?$|^permission$/.test(field);

export function lookedUpIds(value: unknown, field = ""): string[] {
  if (typeof value === "string") return LOOKED_UP.has(field) ? [value.toLowerCase()] : [];
  if (Array.isArray(value)) return value.flatMap((item) => lookedUpIds(item, field));
  if (value && typeof value === "object")
    return Object.entries(value).flatMap(([key, item]) => lookedUpIds(item, key));
  return [];
}
