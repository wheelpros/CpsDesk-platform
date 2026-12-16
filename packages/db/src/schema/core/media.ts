import { sql } from "drizzle-orm";
import { check, foreignKey, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";
import { bytea, tenantPolicy, updatedAt } from "./tenancy";
import { agencies } from "./agencies";
import { clientAccounts, users } from "./people";

export const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

/**
 * The agency's logo, one per theme. Small enough to keep in the database
 * until file storage arrives; served by GET /api/agency/logo. SVG is not
 * accepted, because an SVG can carry script.
 */
export const agencyLogos = pgTable(
  "agency_logos",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    variant: text("variant", { enum: ["light", "dark"] }).notNull(),
    contentType: text("content_type", { enum: LOGO_TYPES }).notNull(),
    content: bytea("content").notNull(),
    // SHA-256 of the content, hex: the ETag, and the cache-busting part of the URL.
    sha256: text("sha256").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.variant] }),
    check("agency_logos_variant_check", sql`${t.variant} in ('light', 'dark')`),
    check(
      "agency_logos_content_type_check",
      sql`${t.contentType} in ('image/png', 'image/jpeg', 'image/webp')`,
    ),
    check("agency_logos_size_check", sql`octet_length(${t.content}) <= 524288`),
    tenantPolicy(() => t.agencyId),
  ],
);

export const PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const PHOTO_MAX_BYTES = 1024 * 1024;

/**
 * A person's profile photo, re-encoded by the API so only pixels are kept,
 * and stored here until file storage arrives, as agency logos are.
 */
export const userPhotos = pgTable(
  "user_photos",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull(),
    contentType: text("content_type", { enum: PHOTO_TYPES }).notNull(),
    content: bytea("content").notNull(),
    // SHA-256 of the content, hex: the ETag, and the cache-busting part of the URL.
    sha256: text("sha256").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.userId] }),
    check(
      "user_photos_content_type_check",
      sql`${t.contentType} in ('image/png', 'image/jpeg', 'image/webp')`,
    ),
    check("user_photos_size_check", sql`octet_length(${t.content}) <= 1048576`),
    foreignKey({
      name: "user_photos_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/** A client company's logo, chosen by its owner and re-encoded like a profile photo. */
export const clientLogos = pgTable(
  "client_logos",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    clientAccountId: uuid("client_account_id").notNull(),
    contentType: text("content_type", { enum: PHOTO_TYPES }).notNull(),
    content: bytea("content").notNull(),
    // SHA-256 of the content, hex: the ETag, and the cache-busting part of the URL.
    sha256: text("sha256").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.clientAccountId] }),
    check(
      "client_logos_content_type_check",
      sql`${t.contentType} in ('image/png', 'image/jpeg', 'image/webp')`,
    ),
    check("client_logos_size_check", sql`octet_length(${t.content}) <= 1048576`),
    foreignKey({
      name: "client_logos_account_fk",
      columns: [t.agencyId, t.clientAccountId],
      foreignColumns: [clientAccounts.agencyId, clientAccounts.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
