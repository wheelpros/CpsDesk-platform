import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  BASE_DOMAIN: z.string().min(1).toLowerCase(),
  API_PORT: z.coerce.number().int().positive().default(3100),
  TRUST_PROXY: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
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
