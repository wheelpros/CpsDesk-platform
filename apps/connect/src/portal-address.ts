import { z } from "zod";

export const portalHost = z
  .string()
  .trim()
  .toLowerCase()
  .max(253)
  .regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/)
  .refine((h) => !/(^|\.)(localhost|internal|local|home|arpa)$/.test(h) && h !== "mcp.cpsdesk.com");

// People paste what their browser shows. Only the hostname matters, and it must still be enrolled.
export function hostFrom(address: string) {
  const host = address
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/[/?#].*$/s, "")
    .replace(/:\d{1,5}$/, "")
    .replace(/\.$/, "");
  return portalHost.safeParse(host).data;
}
