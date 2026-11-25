/* Shared set-up for the projects tests: extra staff, permission grants and quick projects. */
import { hash } from "@node-rs/argon2";
import {
  clientAccounts,
  createDb,
  DEMO_PASSWORD,
  eq,
  userPermissionOverrides,
  users,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import type { Permission } from "@cpsdesk/permissions";
import { agencyIdOf, caller } from "./people";
import { signIn, type TestApp } from "./test-app";

export type StaffRole = "admin" | "super_admin" | "account_manager";
type Call = ReturnType<typeof caller>;

export interface ProjectFixtures {
  owner: { db: Db; pool: { end: () => Promise<void> } };
  acmeId: string;
  call: Call;
  northwind: string;
  blueDune: string;
  /** A new active staff member, signed in. */
  staff: (role: StaffRole, name: string) => Promise<{ id: string; cookie: string }>;
  /** Sets one person's own Allow or Deny, as the Director would. */
  grant: (userId: string, permission: Permission, allowed?: boolean) => Promise<void>;
  setRole: (userId: string, role: StaffRole) => Promise<void>;
  close: () => Promise<void>;
}

let counter = 0;

export async function projectFixtures(testApp: TestApp): Promise<ProjectFixtures> {
  const owner = createDb(testApp.database.ownerUrl, 2);
  const acmeId = await agencyIdOf(testApp.app, "acme");
  const accounts = await withTenant(owner.db, acmeId, (tx) => tx.select().from(clientAccounts));
  const passwordHash = await hash(DEMO_PASSWORD);
  return {
    owner,
    acmeId,
    call: caller(testApp.app),
    northwind: accounts.find((a) => a.name === "Northwind Trading")!.id,
    blueDune: accounts.find((a) => a.name === "Blue Dune Cafe")!.id,
    staff: async (role, name) => {
      const email = `staff-${++counter}-${Date.now()}@acme.test`;
      const [row] = await withTenant(owner.db, acmeId, (tx) =>
        tx
          .insert(users)
          .values({ agencyId: acmeId, kind: "staff", role, name, email, passwordHash })
          .returning(),
      );
      return { id: row!.id, cookie: await signIn(testApp.app, "acme", DEMO_PASSWORD, email) };
    },
    grant: async (userId, permission, allowed = true) => {
      await withTenant(owner.db, acmeId, (tx) =>
        tx
          .insert(userPermissionOverrides)
          .values({ agencyId: acmeId, userId, permission, allowed })
          .onConflictDoUpdate({
            target: [
              userPermissionOverrides.agencyId,
              userPermissionOverrides.userId,
              userPermissionOverrides.permission,
            ],
            set: { allowed },
          }),
      );
    },
    setRole: async (userId, role) => {
      await withTenant(owner.db, acmeId, (tx) =>
        tx.update(users).set({ role }).where(eq(users.id, userId)),
      );
    },
    close: () => owner.pool.end(),
  };
}

/** A valid project body for the Northwind client; override what a test cares about. */
export function projectBody(clientId: string, overrides: Record<string, unknown> = {}) {
  return {
    clientId,
    title: "Website relaunch",
    description: "New site and brand refresh.",
    startDate: "2026-01-05",
    endDate: "2026-03-30",
    status: "active",
    progress: 40,
    managerId: null,
    memberIds: [],
    ...overrides,
  };
}
