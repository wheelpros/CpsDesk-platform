import { sql } from "drizzle-orm";
import { boolean, check, index, integer, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { bytea, createdAt, tenantPolicy } from "./tenancy";
import { agencies } from "./agencies";

export const LOGIN_SLIDE_MAX_BYTES = 2 * 1024 * 1024;

/**
 * The pictures beside the sign-in form. Re-encoded to WebP by the API and kept
 * here, as logos and photos are, until file storage takes them over. Captions
 * are the Director's own words, in whatever language they write them.
 */
export const loginSlides = pgTable(
  "login_slides",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    position: integer("position").notNull(),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    hidden: boolean("hidden").notNull().default(false),
    contentType: text("content_type", { enum: ["image/webp"] }).notNull(),
    content: bytea("content").notNull(),
    // SHA-256 of the content, hex: the ETag, and the cache-busting part of the URL.
    sha256: text("sha256").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("login_slides_agency_id_idx").on(t.agencyId, t.position),
    unique("login_slides_agency_id_id_key").on(t.agencyId, t.id),
    check("login_slides_title_length", sql`char_length(${t.title}) between 1 and 80`),
    check("login_slides_subtitle_length", sql`char_length(${t.subtitle}) <= 160`),
    check("login_slides_content_type_check", sql`${t.contentType} = 'image/webp'`),
    check(
      "login_slides_size_check",
      sql`octet_length(${t.content}) <= ${sql.raw(String(LOGIN_SLIDE_MAX_BYTES))}`,
    ),
    tenantPolicy(() => t.agencyId),
  ],
);
