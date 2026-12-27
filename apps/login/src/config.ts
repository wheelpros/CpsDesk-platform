import { z } from "zod";
import { portalList } from "./portals/portals.js";

const json = z.string().transform((value, context) => {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    context.addIssue({ code: "custom", message: "must be JSON" });
    return z.NEVER;
  }
});

const schema = z
  .object({
    NODE_ENV: z.string().optional(),
    /** This service's own address. Google returns people to /callback on it. */
    LOGIN_PUBLIC_URL: z
      .url({ protocol: /^https?$/ })
      .refine((value) => URL.parse(value)?.origin === value, "must be an address without a path"),
    LOGIN_GOOGLE_CLIENT_ID: z.string().min(1),
    LOGIN_GOOGLE_CLIENT_SECRET: z.string().min(1),
    LOGIN_PORTALS: json.pipe(portalList),
    LOGIN_TRUSTED_PROXY: z
      .string()
      .trim()
      .transform((value) => value || undefined)
      .optional(),
    LOGIN_PORT: z.coerce.number().int().min(1).max(65535).default(3300),
  })
  .superRefine((env, context) => {
    if (env.NODE_ENV !== "production") return;
    if (!env.LOGIN_TRUSTED_PROXY)
      context.addIssue({
        code: "custom",
        path: ["LOGIN_TRUSTED_PROXY"],
        message: "is required in production, otherwise all visitors share one rate limit",
      });
    if ([env.LOGIN_PUBLIC_URL, ...env.LOGIN_PORTALS.map((p) => p.origin)].some(isPlainHttp))
      context.addIssue({
        code: "custom",
        path: ["LOGIN_PORTALS"],
        message: "every address must use https in production",
      });
  });

const isPlainHttp = (address: string) => address.startsWith("http:");

/** Names each bad setting, never its value: some of them are secrets. */
export function readConfig(env: NodeJS.ProcessEnv) {
  const result = schema.safeParse(env);
  if (result.success) return result.data;
  const problems = result.error.issues.map(({ path, message }) => `${String(path[0])}: ${message}`);
  throw new Error(`Invalid sign-in service configuration\n${problems.join("\n")}`);
}
