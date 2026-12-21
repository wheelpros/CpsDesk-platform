import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.string().optional(),
  CONNECT_DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  CONNECT_REDIS_URL: z.url({ protocol: /^rediss?$/ }),
  CONNECT_ENCRYPTION_KEY: z.string().min(1),
  CONNECT_OPENAI_CHALLENGE: z
    .string()
    .max(2048)
    .regex(/^[\x21-\x7e]*$/)
    .optional(),
  CONNECT_TRUSTED_PROXY: z
    .string()
    .trim()
    .transform((value) => value || undefined)
    .optional(),
  CONNECT_PORT: z.coerce.number().int().min(1).max(65535).default(3200),
});

export function readConfig(env: NodeJS.ProcessEnv) {
  const result = schema.safeParse(env);
  if (!result.success) throw Error("Missing or invalid gateway configuration.");
  if (result.data.NODE_ENV === "production" && !result.data.CONNECT_TRUSTED_PROXY)
    throw Error(
      "CONNECT_TRUSTED_PROXY is required in production. Set it to the proxy's address or private CIDR, otherwise all visitors share one rate limit.",
    );
  return result.data;
}
