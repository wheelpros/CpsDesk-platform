import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { agencies } from "../core/agencies";
import { createdAt, tenantPolicy } from "../core/tenancy";
import { contracts } from "./contracts";

export const CONTRACT_SIDES = ["agency", "client"] as const;
export const CONTRACT_EVENTS = [
  "created",
  "uploaded",
  "sent",
  "opened",
  "changes_requested",
  "taken_back",
  "signed",
  "corrected",
] as const;

/**
 * A signature: the name someone typed, with the account they were signed in to.
 * No foreign key to the person, as a signature outlives the account.
 */
export const contractSignatures = pgTable(
  "contract_signatures",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    contractId: uuid("contract_id").notNull(),
    side: text("side", { enum: CONTRACT_SIDES }).notNull(),
    signerUserId: uuid("signer_user_id").notNull(),
    signerEmail: text("signer_email").notNull(),
    fullName: text("full_name").notNull(),
    jobTitle: text("job_title").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("contract_signatures_agency_id_idx").on(t.agencyId),
    unique("contract_signatures_agency_id_id_key").on(t.agencyId, t.id),
    unique("contract_signatures_side_key").on(t.agencyId, t.contractId, t.side),
    check("contract_signatures_side_check", sql`${t.side} in ('agency', 'client')`),
    check("contract_signatures_name_length", sql`char_length(${t.fullName}) between 1 and 150`),
    check("contract_signatures_job_length", sql`char_length(${t.jobTitle}) <= 150`),
    foreignKey({
      name: "contract_signatures_contract_fk",
      columns: [t.agencyId, t.contractId],
      foreignColumns: [contracts.agencyId, contracts.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/**
 * What happened to a contract, for its History tab. Kept apart from the audit
 * trail, which forgets after a while and which only some staff can read.
 */
export const contractEvents = pgTable(
  "contract_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    contractId: uuid("contract_id").notNull(),
    kind: text("kind", { enum: CONTRACT_EVENTS }).notNull(),
    // The name as it was then: the account may be gone later.
    byName: text("by_name").notNull(),
    note: text("note"),
    // Not now(): sending and signing can share a transaction, and one comes first.
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .default(sql`clock_timestamp()`),
  },
  (t) => [
    index("contract_events_agency_id_idx").on(t.agencyId),
    index("contract_events_contract_idx").on(t.agencyId, t.contractId, t.createdAt),
    unique("contract_events_agency_id_id_key").on(t.agencyId, t.id),
    check(
      "contract_events_kind_check",
      sql`${t.kind} in ('created', 'uploaded', 'sent', 'opened', 'changes_requested', 'taken_back', 'signed', 'corrected')`,
    ),
    check("contract_events_note_length", sql`char_length(${t.note}) <= 2000`),
    foreignKey({
      name: "contract_events_contract_fk",
      columns: [t.agencyId, t.contractId],
      foreignColumns: [contracts.agencyId, contracts.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
