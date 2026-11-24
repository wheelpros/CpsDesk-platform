import { ConflictException, ForbiddenException } from "@nestjs/common";

export const STALE_MEETING = "Someone changed this meeting just now. Reload it and try again";
export const cantDoThat = () => new ForbiddenException("You can't do that with this meeting");
export const timeHasPassed = () =>
  new ConflictException({ code: "time_passed", message: "Pick a time that hasn't passed" });
export const notAnOpenTime = () =>
  new ConflictException({
    code: "slot_taken",
    message: "That time isn't open any more. Pick another",
  });

/** Names the first clash; the code lets the page offer to book it anyway. */
export function clashError(clashes: { topic: string }[]) {
  const [first] = clashes;
  const more = clashes.length > 1 ? ` and ${clashes.length - 1} more` : "";
  return new ConflictException({
    code: "meeting_clash",
    message: `This overlaps "${first!.topic}"${more}`,
  });
}
