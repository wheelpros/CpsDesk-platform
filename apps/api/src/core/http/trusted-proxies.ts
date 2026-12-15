import { isIP } from "node:net";
import { z } from "zod";

/** Names proxy-addr knows. "uniquelocal" covers Docker's own networks. */
const RANGE_NAMES = new Set(["loopback", "linklocal", "uniquelocal"]);

function isRange(value: string): boolean {
  if (RANGE_NAMES.has(value)) return true;
  const [address = "", prefix, ...rest] = value.split("/");
  const version = isIP(address);
  if (!version || rest.length) return false;
  if (prefix === undefined) return true;
  // A /0 would trust everyone, which is what naming the proxies avoids.
  return /^[1-9]\d{0,2}$/.test(prefix) && Number(prefix) <= (version === 4 ? 32 : 128);
}

/**
 * Whose X-Forwarded headers count. Naming the proxies means the visitor's
 * address is the last one a trusted proxy saw, so nobody picks their own and
 * dodges the rate limits. "true" trusts whoever connects, and takes the first
 * address in the header.
 */
export const trustedProxiesSchema = z
  .string()
  .default("false")
  .transform((value, context): boolean | string[] => {
    if (value === "true") return true;
    if (value === "false" || value === "") return false;
    const ranges = value.split(",").map((range) => range.trim());
    if (ranges.every(isRange)) return ranges;
    context.addIssue({
      code: "custom",
      message: "must be true, false, or a list of addresses and ranges such as uniquelocal",
    });
    return z.NEVER;
  });
