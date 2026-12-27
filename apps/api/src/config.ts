import type { GoogleClientConfig } from "@cpsdesk/google-identity";
import { signInPortalId } from "@cpsdesk/contracts";
import { z } from "zod";
import { trustedProxiesSchema } from "./core/http/trusted-proxies";
import type { VapidKeys } from "./core/push/push-sender";
import { demoEnv } from "./modules/demo/demo-env";
import { salesEnv } from "./modules/sales/sales-env";

/** Unset and empty both mean "not configured". */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z.url(),
    // Shared rate-limit counters across API instances. Required in production.
    REDIS_URL: z.url().optional(),
    MCP_PILOT: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    MCP_PUBLIC_INQUIRIES: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    MCP_CLIENT_ACCOUNTS: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    MCP_FORM_DELETION: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    MCP_PAGE_TOOLS: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    MCP_TEAM_FORMS: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    MCP_ADMIN_CHANGES: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    MCP_IMAGE_LINKS: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    MCP_SHARED_CHANGES: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    MCP_CONFIRMED_CHANGES: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    MCP_STAFF_READS: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    MCP_CORE_READS: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    MCP_GATEWAY: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    MCP_OAUTH_CIMD: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    MCP_AGENCIES: optional(
      z
        .string()
        .regex(/^[a-z0-9-]+(,[a-z0-9-]+)*$/)
        .transform((value) => value.split(","))
        .refine((ids) => ids.length <= 100 && !ids.includes("demo")),
    ),
    MCP_COOKIE_SECRET: optional(z.string()),
    BASE_DOMAIN: z.string().min(1).toLowerCase(),
    API_PORT: z.coerce.number().int().positive().default(3100),
    RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(300),
    // Sign-in and password attempts per client IP per 15 minutes.
    SIGN_IN_ATTEMPTS_PER_15_MIN: z.coerce.number().int().positive().default(10),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
    // Sign in with Google through the shared service (apps/login): all three, or none.
    GOOGLE_SHARED_URL: optional(z.url({ protocol: /^https?$/ })),
    GOOGLE_SHARED_PORTAL: optional(signInPortalId),
    GOOGLE_SHARED_KEY: optional(z.string().regex(/^[\w-]{43}$/)),
    // Or with a Google client of this server's own: all three, or none.
    GOOGLE_CLIENT_ID: optional(z.string()),
    GOOGLE_CLIENT_SECRET: optional(z.string()),
    GOOGLE_REDIRECT_URI: optional(z.url()),
    // Protects what two-step sign-in stores: `openssl rand -base64 32`. Without it, off (demo and local only).
    TWO_STEP_SECRET: optional(z.string().min(32, "must be at least 32 characters")),
    // Links in emails point at each agency's own address: {subdomain} is filled in.
    WEB_URL_TEMPLATE: z
      .string()
      .refine((value) => value.includes("{subdomain}"), "must contain {subdomain}")
      .default("https://{subdomain}.cpsdesk.com"),
    SMTP_HOST: z.string().min(1).default("127.0.0.1"),
    SMTP_PORT: z.coerce.number().int().positive().default(1025),
    SMTP_USER: optional(z.string()),
    SMTP_PASSWORD: optional(z.string()),
    // Upgrade to TLS with STARTTLS (port 587) or connect over TLS (465). Off for Mailpit.
    SMTP_SECURE: z
      .enum(["true", "false"])
      .default("false")
      .transform((v) => v === "true"),
    // The address mail comes from; the display name is the agency's.
    MAIL_FROM: z.email().default("no-reply@cpsdesk.localhost"),
    // S3-compatible file storage (SeaweedFS locally). The bucket is private: files leave through the API, or by a signed link it hands out.
    S3_ENDPOINT: optional(z.url()),
    S3_REGION: z.string().min(1).default("us-east-1"),
    S3_ACCESS_KEY: z.string().min(1).default("dev_access_key"),
    S3_SECRET_KEY: z.string().min(1).default("dev_secret_key"),
    S3_BUCKET: z.string().min(1).default("cpsdesk"),
    // Browser push for Messages: all three, or none to turn it off. `npx web-push generate-vapid-keys` makes the pair.
    PUSH_PUBLIC_KEY: optional(z.string()),
    PUSH_PRIVATE_KEY: optional(z.string()),
    PUSH_SUBJECT: optional(
      z.string().regex(/^(mailto:|https:\/\/)/, "must be a mailto: or https: address"),
    ),
    TRUST_PROXY: trustedProxiesSchema,
    ...demoEnv,
    ...salesEnv,
  })
  .refine((env) => !env.SALES_DESK || !env.DEMO_MODE, {
    message: "SALES_DESK can't be a demo site: it holds real people's details",
    path: ["SALES_DESK"],
  })
  .refine((env) => !env.SALES_DESK || (env.DEMO_SITE_URL && env.DEMO_SITE_KEY), {
    message: "SALES_DESK needs DEMO_SITE_URL and DEMO_SITE_KEY",
    path: ["DEMO_SITE_URL"],
  })
  .refine((env) => env.NODE_ENV !== "production" || !env.DEMO_SITE_URL?.startsWith("http:"), {
    message: "must use https in production",
    path: ["DEMO_SITE_URL"],
  })
  .refine((env) => !env.DEMO_LINKS || env.DEMO_MODE, {
    message: "DEMO_LINKS needs DEMO_MODE: private demos belong to a demo site",
    path: ["DEMO_LINKS"],
  })
  .refine(
    (env) => !env.MCP_PILOT || (env.REDIS_URL && (env.MCP_COOKIE_SECRET?.trim().length ?? 0) >= 32),
    {
      message: "MCP_PILOT requires REDIS_URL and MCP_COOKIE_SECRET (at least 32 characters)",
      path: ["MCP_PILOT"],
    },
  )
  .refine((env) => !env.MCP_AGENCIES || !env.DEMO_MODE, {
    message: "MCP_AGENCIES cannot use demo account switching",
  })
  .refine((env) => env.NODE_ENV !== "production" || env.DEMO_MODE || env.TWO_STEP_SECRET, {
    message: "TWO_STEP_SECRET is required in production, except on a demo site",
    path: ["TWO_STEP_SECRET"],
  })
  .refine((env) => env.NODE_ENV !== "production" || env.REDIS_URL, {
    message: "REDIS_URL is required in production",
    path: ["REDIS_URL"],
  })
  .refine(
    (env) =>
      [env.PUSH_PUBLIC_KEY, env.PUSH_PRIVATE_KEY, env.PUSH_SUBJECT].every(Boolean) ||
      ![env.PUSH_PUBLIC_KEY, env.PUSH_PRIVATE_KEY, env.PUSH_SUBJECT].some(Boolean),
    {
      message: "set PUSH_PUBLIC_KEY, PUSH_PRIVATE_KEY and PUSH_SUBJECT together",
      path: ["PUSH_PUBLIC_KEY"],
    },
  )
  .refine((env) => !env.GOOGLE_CLIENT_ID || (env.GOOGLE_CLIENT_SECRET && env.GOOGLE_REDIRECT_URI), {
    message: "GOOGLE_CLIENT_ID needs GOOGLE_CLIENT_SECRET and GOOGLE_REDIRECT_URI",
    path: ["GOOGLE_CLIENT_ID"],
  })
  .refine(
    ({ GOOGLE_SHARED_URL, GOOGLE_SHARED_PORTAL, GOOGLE_SHARED_KEY }) => {
      const set = [GOOGLE_SHARED_URL, GOOGLE_SHARED_PORTAL, GOOGLE_SHARED_KEY].filter(Boolean);
      return set.length === 0 || set.length === 3;
    },
    {
      message: "set GOOGLE_SHARED_URL, GOOGLE_SHARED_PORTAL and GOOGLE_SHARED_KEY together",
      path: ["GOOGLE_SHARED_URL"],
    },
  )
  .refine((env) => !env.GOOGLE_SHARED_URL || !env.GOOGLE_CLIENT_ID, {
    message: "choose GOOGLE_SHARED_* or GOOGLE_CLIENT_ID, not both",
    path: ["GOOGLE_SHARED_URL"],
  })
  .refine((env) => env.NODE_ENV !== "production" || !env.GOOGLE_SHARED_URL?.startsWith("http:"), {
    message: "must use https in production",
    path: ["GOOGLE_SHARED_URL"],
  });

export type AppConfig = z.infer<typeof envSchema>;

export interface SharedGoogleConfig {
  url: string;
  portal: string;
  key: string;
}

/** The shared sign-in service when this server uses it, otherwise null. */
export function sharedGoogleConfig(config: AppConfig): SharedGoogleConfig | null {
  const { GOOGLE_SHARED_URL, GOOGLE_SHARED_PORTAL, GOOGLE_SHARED_KEY } = config;
  if (!GOOGLE_SHARED_URL || !GOOGLE_SHARED_PORTAL || !GOOGLE_SHARED_KEY) return null;
  return { url: GOOGLE_SHARED_URL, portal: GOOGLE_SHARED_PORTAL, key: GOOGLE_SHARED_KEY };
}

/** This server's own Google client when it has one, otherwise null. */
export function directGoogleConfig(config: AppConfig): GoogleClientConfig | null {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI } = config;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) return null;
  return {
    clientId: GOOGLE_CLIENT_ID,
    clientSecret: GOOGLE_CLIENT_SECRET,
    redirectUri: GOOGLE_REDIRECT_URI,
  };
}

/** A demo site with personal links is for invited visitors only, and the sales desk for its own people. */
export const takesSignUps = (config: AppConfig): boolean =>
  !config.DEMO_LINKS && !config.SALES_DESK;

/** Whether people can sign in with Google here, by either route. */
export const offersGoogle = (config: AppConfig): boolean =>
  Boolean(sharedGoogleConfig(config) ?? directGoogleConfig(config));

/** The VAPID keys for browser push when configured, otherwise null. */
export function pushKeys(config: AppConfig): VapidKeys | null {
  const { PUSH_PUBLIC_KEY, PUSH_PRIVATE_KEY, PUSH_SUBJECT } = config;
  if (!PUSH_PUBLIC_KEY || !PUSH_PRIVATE_KEY || !PUSH_SUBJECT) return null;
  return { publicKey: PUSH_PUBLIC_KEY, privateKey: PUSH_PRIVATE_KEY, subject: PUSH_SUBJECT };
}

/** The agency's web address, for links in emails. */
export function webUrlOf(config: AppConfig, subdomain: string, path: string): string {
  return config.WEB_URL_TEMPLATE.replace("{subdomain}", subdomain) + path;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid environment:\n  ${problems.join("\n  ")}`);
  }
  return parsed.data;
}

export const APP_CONFIG = Symbol("APP_CONFIG");
