import { ConflictException } from "@nestjs/common";
import { clashError, STALE_MEETING, timeHasPassed } from "./meeting-errors";
import type { MeetingsRepository, MeetingWrite } from "./meetings.repository";

/* Write steps shared by the staff, client and public booking sides. */

export async function applyChange(
  meetings: MeetingsRepository,
  agencyId: string,
  id: string,
  version: number,
  write: MeetingWrite,
) {
  const outcome = await meetings.change(agencyId, id, version, write);
  if (outcome.kind === "clash") throw clashError(outcome.clashes);
  if (outcome.kind === "stale") throw new ConflictException(STALE_MEETING);
}

export function futureInstant(value: string): Date {
  const at = new Date(value);
  if (at <= new Date()) throw timeHasPassed();
  return at;
}
