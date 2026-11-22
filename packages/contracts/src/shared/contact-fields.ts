import { z } from "zod";

/** Empty means "none": a cleared field is stored as null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null)
    .nullable();

export const phoneSchema = optionalText(40).refine(
  (value) => value === null || /^\+?[0-9][0-9 ()./-]{2,38}$/.test(value),
  "Use digits, spaces and + ( ) - only",
);

/** wa.me needs the country code, so the number must start with one. */
export const whatsappSchema = optionalText(40).refine(
  (value) => value === null || /^\+[1-9][0-9 ()-]{5,38}$/.test(value),
  "Start with the country code, like +44",
);

/** https:// is added when it's left off. Only web links are kept. */
export const websiteSchema = optionalText(300)
  .transform((value) => (value && !/^[a-z][a-z0-9+.-]*:/i.test(value) ? `https://${value}` : value))
  .refine(
    (value) => value === null || z.url({ protocol: /^https?$/ }).safeParse(value).success,
    "Enter a web address, like example.com",
  );

export const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());
