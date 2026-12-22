import { hash } from "@node-rs/argon2";
import { DEMO_PASSWORD, users, withTenant } from "@cpsdesk/db";
import type { ProjectFixtures } from "./project-fixtures";
import { signIn, type TestApp } from "./test-app";

let made = 0;

/** Someone on Northwind's team; not joined, they were invited and never set a password. */
export async function clientPerson(
  f: ProjectFixtures,
  { app }: TestApp,
  { joined = true }: { joined?: boolean } = {},
) {
  const name = `Member ${++made}`;
  const email = `member-${made}@northwind.test`;
  const passwordHash = joined ? await hash(DEMO_PASSWORD) : null;
  const [row] = await withTenant(f.owner.db, f.acmeId, (tx) =>
    tx
      .insert(users)
      .values({
        agencyId: f.acmeId,
        kind: "client",
        clientAccountId: f.northwind,
        name,
        email,
        passwordHash,
      })
      .returning({ id: users.id }),
  );
  const cookie = joined ? await signIn(app, "acme", DEMO_PASSWORD, email) : "";
  return { id: row!.id, name, email, cookie };
}
