import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { tenantPolicy } from "./tenancy";
import { agencies } from "./agencies";
import { users } from "./people";

/*
 * The Director's permission choices. Only changed keys are stored, so an
 * agency with no rows behaves exactly as the catalog defaults say.
 */
const permissionChoice = {
  permission: text("permission").notNull(),
  allowed: boolean("allowed").notNull(),
  updatedBy: uuid("updated_by"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

/** Per role, for everyone in it. */
export const rolePermissions = pgTable(
  "role_permissions",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    role: text("role", { enum: ["admin", "super_admin", "account_manager"] }).notNull(),
    ...permissionChoice,
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.role, t.permission] }),
    index("role_permissions_agency_id_idx").on(t.agencyId),
    check(
      "role_permissions_role_check",
      sql`${t.role} in ('admin', 'super_admin', 'account_manager')`,
    ),
    tenantPolicy(() => t.agencyId),
  ],
);

/** Per person, beating their role. */
export const userPermissionOverrides = pgTable(
  "user_permission_overrides",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull(),
    ...permissionChoice,
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.userId, t.permission] }),
    index("user_permission_overrides_agency_id_idx").on(t.agencyId),
    foreignKey({
      name: "user_permission_overrides_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
