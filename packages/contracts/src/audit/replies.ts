import { z } from "zod";
import { pageOf } from "../shared/paging";
import { AUDIT_AREAS } from "./areas";
import { AUDIT_STATUS_SETS } from "./fields";

const fieldKindSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.enum(["text", "date", "datetime", "count", "minutes", "percent", "permission"]),
  }),
  z.object({ kind: z.enum(["person", "people"]) }),
  z.object({ kind: z.literal("status"), of: z.enum(AUDIT_STATUS_SETS) }),
]);

/** One value that changed. People are already names; status values are keys the web translates. */
export const auditChangeSchema = z.object({
  field: z.string(),
  kind: fieldKindSchema,
  before: z.unknown(),
  after: z.unknown(),
});
export type AuditChange = z.infer<typeof auditChangeSchema>;

/** Who made the change, as they were when they made it. */
export const auditActorSchema = z.object({
  id: z.uuid().nullable(),
  name: z.string().nullable(),
  /** A staff role, or "client". */
  role: z.string().nullable(),
  company: z.string().nullable(),
  removed: z.boolean(),
});
export type AuditActor = z.infer<typeof auditActorSchema>;

export const auditEventSchema = z.object({
  id: z.uuid(),
  action: z.string(),
  area: z.enum(AUDIT_AREAS).nullable(),
  actor: auditActorSchema,
  via: z.enum(["browser", "ai", "system"]),
  target: z.object({
    type: z.string().nullable(),
    id: z.string().nullable(),
    label: z.string().nullable(),
    /** False once the record is deleted, so the page shows it without a link. */
    exists: z.boolean(),
  }),
  client: z.object({ id: z.uuid(), name: z.string() }).nullable(),
  changes: z.array(auditChangeSchema),
  createdAt: z.iso.datetime(),
});
export type AuditEvent = z.infer<typeof auditEventSchema>;

/** Newest first, ten to a page. */
export const auditPageSchema = pageOf(auditEventSchema);
export type AuditPage = z.infer<typeof auditPageSchema>;

/** Everyone and every client the filters can pick, removed people included. */
export const auditFiltersSchema = z.object({
  people: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      kind: z.enum(["staff", "client"]),
      role: z.string().nullable(),
      company: z.string().nullable(),
      removed: z.boolean(),
    }),
  ),
  clients: z.array(z.object({ id: z.uuid(), name: z.string() })),
});
export type AuditFilters = z.infer<typeof auditFiltersSchema>;
