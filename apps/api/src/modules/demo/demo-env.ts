import { z } from "zod";

const flag = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true");
const number = (min: number, max: number, usual: number) =>
  z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.coerce.number().int().min(min).max(max).default(usual),
  );
const text = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema);

/** What a demo site is told about itself. Nothing here does anything on a real portal. */
export const demoEnv = {
  // Anyone signed in may switch to any account in the agency, to show each role's view.
  DEMO_MODE: flag,
  // The main demo's Director can also give visitors links to demos of their own.
  DEMO_LINKS: flag,
  DEMO_SUBDOMAIN: text(
    z
      .string()
      .regex(/^[a-z0-9-]+$/)
      .default("demo"),
  ),
  // Where a visitor's "Talk to us" leads.
  DEMO_CONTACT_URL: text(z.url({ protocol: /^https$/ }).default("https://cpsdesk.com/contact/")),
  // Demos that can be open at once.
  DEMO_LINKS_LIMIT: number(1, 200, 20),
  // How long a demo lasts from its first opening, unless the Director picks otherwise.
  DEMO_LINK_DAYS: number(1, 90, 7),
  // How long a link waits for its first opening.
  DEMO_LINK_UNOPENED_DAYS: number(1, 90, 14),
  // How long an ended demo is kept, in case the visitor gets more time.
  DEMO_COPY_KEPT_DAYS: number(1, 90, 7),
  // What a visitor may add and delete on each page.
  DEMO_COPY_ADDITIONS: number(0, 1000, 5),
  DEMO_COPY_DELETIONS: number(0, 1000, 2),
};
