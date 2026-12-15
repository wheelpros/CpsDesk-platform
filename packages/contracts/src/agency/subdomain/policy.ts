import { z } from "zod";
import { PRODUCT_NAME, RESERVED_SUBDOMAINS } from "./reserved";

const MIN_LENGTH = 3;
const MAX_LENGTH = 63;
const LABEL = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;

/** Digits people read as letters, so "adm1n" counts as "admin". */
const LOOKALIKES: Readonly<Record<string, string>> = {
  "0": "o",
  "1": "i",
  l: "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
};

/** How a name looks at a glance: without hyphens, and with lookalike characters made one. */
const skeletonOf = (label: string) =>
  label.replace(/-/g, "").replace(/[013457l]/g, (character) => LOOKALIKES[character]!);

const RESERVED_SKELETONS = new Set(RESERVED_SUBDOMAINS.map(skeletonOf));
const PRODUCT_SKELETON = skeletonOf(PRODUCT_NAME);

export type SubdomainProblem = "length" | "characters" | "double_hyphen" | "digits" | "reserved";

/** Why a new agency can't have this name, or null. Names already in use are the database's to refuse. */
export function subdomainProblem(label: string): SubdomainProblem | null {
  if (label.length < MIN_LENGTH || label.length > MAX_LENGTH) return "length";
  if (!LABEL.test(label)) return "characters";
  // Also rules out "xn--" names, which browsers show as other scripts.
  if (label.includes("--")) return "double_hyphen";
  if (!/[a-z]/.test(label)) return "digits";

  const skeleton = skeletonOf(label);
  if (RESERVED_SKELETONS.has(skeleton) || skeleton.includes(PRODUCT_SKELETON)) return "reserved";
  return null;
}

/** Each rule as the end of a sentence about the name. */
export const SUBDOMAIN_RULES: Record<SubdomainProblem, string> = {
  length: `must be ${MIN_LENGTH} to ${MAX_LENGTH} characters`,
  characters: "may only use a to z, 0 to 9 and inner hyphens",
  double_hyphen: "can't have two hyphens in a row",
  digits: "needs at least one letter",
  reserved: "is reserved, or looks like a reserved name",
};

/** The name of a new agency's address, or a new name for an existing one. */
export const subdomainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .superRefine((label, context) => {
    const problem = subdomainProblem(label);
    if (problem) context.addIssue({ code: "custom", message: SUBDOMAIN_RULES[problem] });
  });

/** A company with a server of its own may call its address "portal", as in portal.acme.com. */
export const DEDICATED_SUBDOMAIN = "portal";
export const dedicatedSubdomainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.literal(DEDICATED_SUBDOMAIN).or(subdomainSchema));
