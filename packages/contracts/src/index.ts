/*
 * One definition of every request and reply, shared by the web app, the API
 * and (later) the AI server. The API validates input with these schemas and
 * the web app types its calls with them.
 */
import { z } from "zod";

export const localeSchema = z.enum(["ar", "en"]);
export type Locale = z.infer<typeof localeSchema>;

/** The agency the current host name belongs to: what the shell needs to brand itself. */
export const agencySchema = z.object({
  id: z.uuid(),
  subdomain: z.string(),
  name: z.string(),
  nameAr: z.string().nullable(),
  defaultLocale: localeSchema,
});
export type Agency = z.infer<typeof agencySchema>;

export const clientAccountSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  createdAt: z.iso.datetime(),
});
export type ClientAccount = z.infer<typeof clientAccountSchema>;

export const createClientAccountSchema = z.object({
  name: z.string().trim().min(1).max(200),
});
export type CreateClientAccount = z.infer<typeof createClientAccountSchema>;

export const listOf = <T extends z.ZodType>(item: T) => z.object({ items: z.array(item) });

export const healthSchema = z.object({
  status: z.literal("ok"),
  database: z.enum(["up", "down"]),
});
export type Health = z.infer<typeof healthSchema>;

/** The one error shape every endpoint returns. */
export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
