import { z } from "zod";

const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

/** What the sales desk's own server is told. Nothing here does anything on a portal or the demo. */
export const salesEnv = {
  // This server is the sales desk: it follows demo requests up, and is no agency's portal.
  SALES_DESK: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  // The SHA-256 of the key the website sends requests with. Without it, none are taken.
  DEMO_REQUESTS_KEY_HASH: optional(z.string().regex(/^[0-9a-f]{64}$/)),
  // The demo site the desk makes demos on, and the key that site knows the hash of.
  DEMO_SITE_URL: optional(z.url({ protocol: /^https?$/ })),
  DEMO_SITE_KEY: optional(z.string().regex(/^[\w-]{43}$/)),
};
