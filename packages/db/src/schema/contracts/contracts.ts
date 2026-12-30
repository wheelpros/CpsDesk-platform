import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { agencies } from "../core/agencies";
import { clientAccounts, users } from "../core/people";
import { createdAt, tenantPolicy, updatedAt } from "../core/tenancy";
import type { ContractPartyDetails, ContractWording } from "./contract-text";

export const CONTRACT_SOURCES = ["written", "pdf", "paper"] as const;
export const CONTRACT_TYPES = [
  "project",
  "service",
  "consultancy",
  "supply",
  "support",
  "partnership",
  "other",
] as const;
export const CONTRACT_STATUSES = ["draft", "waiting", "changes", "signed"] as const;

/**
 * A contract between the agency and one client: written here, or a PDF that is
 * signed here or was signed on paper. Its text changes only while it is a draft
 * or the client has asked for changes. When a staff account goes, a trigger in
 * the contracts_rls migration hands its contracts to the Director; the client
 * signer's foreign key (SET NULL of that column alone) is there too.
 */
export const contracts = pgTable(
  "contracts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    // Counts up within the agency; shown as CON-003.
    number: integer("number").notNull(),
    clientAccountId: uuid("client_account_id").notNull(),
    authorUserId: uuid("author_user_id").notNull(),
    source: text("source", { enum: CONTRACT_SOURCES }).notNull(),
    type: text("type", { enum: CONTRACT_TYPES }).notNull(),
    status: text("status", { enum: CONTRACT_STATUSES }).notNull().default("draft"),
    // Empty while a draft has no name yet.
    title: text("title").notNull(),
    // What the contract is written in: one of the portal's languages.
    language: text("language").notNull(),
    startsOn: date("starts_on"),
    endsOn: date("ends_on"),
    firstParty: jsonb("first_party").$type<ContractPartyDetails>().notNull(),
    secondParty: jsonb("second_party").$type<ContractPartyDetails>().notNull(),
    wording: jsonb("wording").$type<ContractWording>().notNull(),
    fileName: text("file_name"),
    fileSizeBytes: bigint("file_size_bytes", { mode: "number" }),
    fileSha256: text("file_sha256"),
    fileStorageKey: text("file_storage_key"),
    staffSignerUserId: uuid("staff_signer_user_id"),
    // Null once the person has left: the client's owner signs instead.
    clientSignerUserId: uuid("client_signer_user_id"),
    // What the team wrote to the client with it.
    message: text("message"),
    // What the client asked to change, until it is sent again.
    changesNote: text("changes_note"),
    reminderDays: integer("reminder_days"),
    remindedAt: timestamp("reminded_at", { withTimezone: true }),
    // Goes up with every change, so nobody signs or overwrites a text they haven't seen.
    version: integer("version").notNull().default(1),
    // The first time the client could see it. From then on the client can't be changed.
    releasedAt: timestamp("released_at", { withTimezone: true }),
    // The first time someone at the client opened it since it was last sent.
    openedAt: timestamp("opened_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("contracts_agency_id_idx").on(t.agencyId),
    index("contracts_status_idx").on(t.agencyId, t.status, t.endsOn),
    index("contracts_client_idx").on(t.agencyId, t.clientAccountId, t.status),
    index("contracts_author_idx").on(t.agencyId, t.authorUserId),
    unique("contracts_agency_id_id_key").on(t.agencyId, t.id),
    unique("contracts_number_key").on(t.agencyId, t.number),
    uniqueIndex("contracts_file_storage_key").on(t.fileStorageKey),
    check("contracts_source_check", sql`${t.source} in ('written', 'pdf', 'paper')`),
    check(
      "contracts_type_check",
      sql`${t.type} in ('project', 'service', 'consultancy', 'supply', 'support', 'partnership', 'other')`,
    ),
    check("contracts_status_check", sql`${t.status} in ('draft', 'waiting', 'changes', 'signed')`),
    check("contracts_title_length", sql`char_length(${t.title}) <= 200`),
    check("contracts_message_length", sql`char_length(${t.message}) <= 1000`),
    check("contracts_changes_note_length", sql`char_length(${t.changesNote}) <= 2000`),
    check("contracts_reminder_days_check", sql`${t.reminderDays} between 1 and 365`),
    check(
      "contracts_file_check",
      sql`(${t.source} <> 'written') = (${t.fileStorageKey} is not null)
        and num_nulls(${t.fileName}, ${t.fileSizeBytes}, ${t.fileSha256}, ${t.fileStorageKey}) in (0, 4)`,
    ),
    // Whatever leaves the team's hands has a name and both its dates.
    check(
      "contracts_sent_check",
      sql`${t.status} in ('draft', 'changes')
        or (${t.title} <> '' and num_nulls(${t.startsOn}, ${t.endsOn}) = 0 and ${t.endsOn} > ${t.startsOn})`,
    ),
    check(
      "contracts_released_check",
      sql`${t.status} not in ('waiting', 'changes') or ${t.releasedAt} is not null`,
    ),
    foreignKey({
      name: "contracts_client_fk",
      columns: [t.agencyId, t.clientAccountId],
      foreignColumns: [clientAccounts.agencyId, clientAccounts.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "contracts_author_fk",
      columns: [t.agencyId, t.authorUserId],
      foreignColumns: [users.agencyId, users.id],
    }),
    foreignKey({
      name: "contracts_staff_signer_fk",
      columns: [t.agencyId, t.staffSignerUserId],
      foreignColumns: [users.agencyId, users.id],
    }),
    tenantPolicy(() => t.agencyId),
  ],
);
