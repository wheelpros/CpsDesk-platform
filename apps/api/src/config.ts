import { z } from "zod";

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z.url(),
    // Shared rate-limit counters across API instances. Required in production.
    REDIS_URL: z.url().optional(),
    BASE_DOMAIN: z.string().min(1).toLowerCase(),
    API_PORT: z.coerce.number().int().positive().default(3100),
    RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(300),
    // Sign-in and password attempts per client IP per 15 minutes.
    SIGN_IN_ATTEMPTS_PER_15_MIN: z.coerce.number().int().positive().default(10),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
    TRUST_PROXY: z
      .enum(["true", "false"])
      .default("false")
      .transform((v) => v === "true"),
  })
  .refine((env) => env.NODE_ENV !== "production" || env.REDIS_URL, {
    message: "REDIS_URL is required in production",
    path: ["REDIS_URL"],
  });

export type AppConfig = z.infer<typeof envSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid environment:\n  ${problems.join("\n  ")}`);
  }
  return parsed.data;
}

export const APP_CONFIG = Symbol("APP_CONFIG");
