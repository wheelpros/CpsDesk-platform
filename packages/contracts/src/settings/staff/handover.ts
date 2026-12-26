/* What a staff member holds, for handing over when they leave or change role. */
import { z } from "zod";
import { staffOptionSchema } from "./replies";
import { assignableStaffRoleSchema } from "./requests";

export const HELD_AREAS = ["clients", "projects", "reviews", "meetings"] as const;
export type HeldArea = (typeof HELD_AREAS)[number];
/** How many of each area the reply names; the count covers them all. */
export const HELD_SHOWN = 5;

const namedSchema = z.object({ id: z.uuid(), name: z.string() });

/** With a replacement in mind, each item says whether it would move to them. */
export const staffHoldingsQuerySchema = z.object({ to: z.uuid().optional() });
export type StaffHoldingsQuery = z.infer<typeof staffHoldingsQuerySchema>;

const heldItemSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  /** A meeting's time; null for the rest. */
  at: z.iso.datetime({ offset: true }).nullable(),
  /** False when the replacement may not hold it, so it stays as it is. */
  moves: z.boolean(),
  /** A meeting at the same time as one the replacement already has. */
  clashes: z.boolean(),
});
export type HeldItem = z.infer<typeof heldItemSchema>;

export const staffHoldingsSchema = z.object({
  /** Who could take over: active staff who have signed in. */
  successors: z.array(staffOptionSchema),
  areas: z.array(
    z.object({
      area: z.enum(HELD_AREAS),
      count: z.int().positive(),
      moving: z.int().nonnegative(),
      items: z.array(heldItemSchema).max(HELD_SHOWN),
    }),
  ),
});
export type StaffHoldings = z.infer<typeof staffHoldingsSchema>;

export const staffRoleChangeQuerySchema = z.object({ role: assignableStaffRoleSchema });
export type StaffRoleChangeQuery = z.infer<typeof staffRoleChangeQuerySchema>;

/** What giving someone this role would do, for the Director to see before saving. */
export const staffRoleChangeSchema = z.object({
  /** The clients whose team they are on. */
  clients: z.array(namedSchema),
  /** Those that already have an Account Manager: one of the two has to come off. */
  conflicts: z.array(z.object({ client: namedSchema, manager: namedSchema })),
  /** Those left without an Account Manager. */
  leftWithout: z.array(namedSchema),
  /** Permissions the role adds and takes away. */
  gains: z.array(z.string()),
  loses: z.array(z.string()),
  /** Their own exceptions, which outlive the change unless they are cleared. */
  exceptions: z.array(z.object({ permission: z.string(), allowed: z.boolean() })),
});
export type StaffRoleChange = z.infer<typeof staffRoleChangeSchema>;
