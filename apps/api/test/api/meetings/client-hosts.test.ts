import { expect, it } from "vitest";
import { ClientHostsService } from "../../../src/modules/meetings/client/client-hosts.service";
import { MeetingRecipientsRepository } from "../../../src/modules/meetings/notify/meeting-recipients.repository";
import { agencyIdOf } from "../support/people";
import { meetingFixture } from "./meeting-fixture";

const fixture = meetingFixture();

it("checks current permissions in team order and only falls back for unassigned clients", async () => {
  const { testApp, f } = fixture();
  const hosts = testApp.app.get(ClientHostsService);
  const people = testApp.app.get(MeetingRecipientsRepository);
  const first = await f.staff("admin", "First");
  const second = await f.staff("admin", "Second");
  const staff = await people.activeStaff(f.acmeId);
  const team = [second, first].map(({ id }) => staff.find((person) => person.id === id)!);
  for (const person of team) await f.grant(person.id, "calendar.use");
  await f.grant(first.id, "clients.view_all", false);
  await f.grant(second.id, "clients.view_all");

  const assigned = async () => (await hosts.answerers(f.acmeId, team)).map((p) => p.id);
  const unassigned = async () => (await hosts.answerers(f.acmeId, [])).map((p) => p.id);
  expect(await assigned()).toEqual([second.id, first.id]);
  const fallback = await unassigned();
  expect(fallback).toContain(second.id);
  expect(fallback).not.toContain(first.id);
  await f.grant(second.id, "calendar.use", false);
  expect(await assigned()).toEqual([first.id]);
  expect(await unassigned()).not.toContain(second.id);
  await f.grant(first.id, "calendar.use", false);
  expect(await assigned()).toEqual([]);
  expect(await unassigned()).toContain(staff.find((p) => p.role === "director")!.id);

  const beta = await agencyIdOf(testApp.app, "beta");
  const other = await hosts.answerers(beta, []);
  expect(other.length).toBeGreaterThan(0);
  expect(other.every((person) => person.agencyId === beta)).toBe(true);
});
