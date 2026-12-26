import { agencies, eq, projectPhases, sql, withTenant } from "@cpsdesk/db";
import { beforeAll, describe, expect, it } from "vitest";
import { PhaseGoingLiveService } from "../../../src/modules/projects/phases/going-live/phase-going-live.service";
import { noticesOf } from "../notifications/notices";
import { signInAs } from "../support/people";
import { phaseFixture } from "./phase-fixture";

const fixture = phaseFixture();
let client: string;

beforeAll(async () => {
  client = await signInAs(fixture().testApp.app, "client");
});

const told = async (id: string) =>
  (await noticesOf({ f: fixture().f }, client, "projects.phase_published")).filter(
    (notice) => notice.target.id === id,
  );

const announce = (id: string) =>
  fixture().testApp.app.get(PhaseGoingLiveService).announce(fixture().f.acmeId, id);

/** Dates the phase this many minutes from now, by the agency's own day and clock. */
const setMoment = (id: string, minutes: number) => {
  const { f } = fixture();
  return withTenant(f.owner.db, f.acmeId, async (tx) => {
    const [agency] = await tx.select().from(agencies).where(eq(agencies.id, f.acmeId));
    const local = sql`((now() + make_interval(mins => ${minutes}::int))
      at time zone ${agency!.timeZone}::text)`;
    await tx
      .update(projectPhases)
      .set({ date: sql`${local}::date`, time: sql`${local}::time` })
      .where(eq(projectPhases.id, id));
  });
};

describe("a phase dated today with a time", () => {
  it("stays hidden from the client until that time, then they are told once", async () => {
    const { addPhase, getPhase, manager, inDays } = fixture();
    const id = await addPhase(manager, { date: inDays(2), time: "10:00", publishNow: false });
    await setMoment(id, 5);
    expect((await getPhase(manager, id)).json().visibility).toBe("scheduled");
    expect((await getPhase(client, id)).statusCode).toBe(404);
    await announce(id);
    expect(await told(id)).toHaveLength(0);

    await setMoment(id, -1);
    expect((await getPhase(manager, id)).json().visibility).toBe("published");
    expect((await getPhase(client, id)).statusCode).toBe(200);
    await announce(id);
    await announce(id);
    expect(await told(id)).toHaveLength(1);
  });

  it("keeps a draft's planned date without scheduling it", async () => {
    const { addPhase, getPhase, manager, inDays } = fixture();
    const plan = { date: inDays(2), time: "10:00" };
    const id = await addPhase(manager, { ...plan, publishNow: false, keepDraft: true });
    expect((await getPhase(manager, id)).json()).toMatchObject({ ...plan, visibility: "draft" });
    await setMoment(id, -1);
    await announce(id);
    expect(await told(id)).toHaveLength(0);
    expect((await getPhase(client, id)).statusCode).toBe(404);
  });
});
