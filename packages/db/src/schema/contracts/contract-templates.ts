import { sql } from "drizzle-orm";
import { check, index, integer, jsonb, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { agencies } from "../core/agencies";
import { createdAt, tenantPolicy, updatedAt } from "../core/tenancy";
import type { ContractWording } from "./contract-text";
import { CONTRACT_TYPES } from "./contracts";

/** The agency's own wording for a kind of contract, in one language. Shared by the whole team. */
export const contractTemplates = pgTable(
  "contract_templates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    type: text("type", { enum: CONTRACT_TYPES }).notNull(),
    language: text("language").notNull(),
    wording: jsonb("wording").$type<ContractWording>().notNull(),
    version: integer("version").notNull().default(1),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("contract_templates_agency_id_idx").on(t.agencyId),
    unique("contract_templates_agency_id_id_key").on(t.agencyId, t.id),
    check("contract_templates_name_length", sql`char_length(${t.name}) between 1 and 100`),
    check(
      "contract_templates_type_check",
      sql`${t.type} in ('project', 'service', 'consultancy', 'supply', 'support', 'partnership', 'other')`,
    ),
    tenantPolicy(() => t.agencyId),
  ],
);
