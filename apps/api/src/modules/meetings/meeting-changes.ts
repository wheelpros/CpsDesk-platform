import { ConflictException } from "@nestjs/common";
import { clashError, STALE_MEETING } from "./rules/meeting-errors";
import type { MeetingWrite } from "./meeting-record";
import type { MeetingWritesRepository } from "./meeting-writes.repository";

/* A change shared by the staff and client sides, refused on a clash or a stale version. */

export async function applyChange(
  writes: MeetingWritesRepository,
  agencyId: string,
  id: string,
  version: number,
  write: MeetingWrite,
) {
  const outcome = await writes.change(agencyId, id, version, write);
  if (outcome.kind === "clash") throw clashError(outcome.clashes);
  if (outcome.kind === "stale") throw new ConflictException(STALE_MEETING);
}
