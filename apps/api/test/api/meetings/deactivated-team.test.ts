import { expect, it } from "vitest";
import { clientStaff, eq, withTenant } from "@cpsdesk/db";
import { meetingFixture } from "./meeting-fixture";

const fixture = meetingFixture();

it("hands a client's requests to whoever sees all clients once its whole team is deactivated", async () => {
  const { f, director, upcoming } = fixture();
  const team = await withTenant(f.owner.db, f.acmeId, (tx) =>
    tx
      .select({ id: clientStaff.userId })
      .from(clientStaff)
      .where(eq(clientStaff.clientAccountId, f.northwind)),
  );
  const setActive = (id: string, active: boolean) =>
    f.call(director, "PUT", `/api/settings/staff/${id}/active`, { active });
  const topics = async () => (await upcoming(director)).map((meeting) => meeting.topic);

  const [last, ...others] = team;
  for (const { id } of others) await setActive(id, false);
  expect(await topics()).not.toContain("Website copy review");

  await setActive(last!.id, false);
  const seen = await upcoming(director);
  const request = seen.find((meeting) => meeting.topic === "Website copy review");
  expect(request).toMatchObject({ viewerState: "needs_answer" });
  expect((await f.call(director, "GET", `/api/meetings/${request!.id}`)).statusCode).toBe(200);
  expect(seen.map((meeting) => meeting.topic)).not.toContain("Q1 campaign kickoff");

  await setActive(last!.id, true);
  expect(await topics()).not.toContain("Website copy review");
});
