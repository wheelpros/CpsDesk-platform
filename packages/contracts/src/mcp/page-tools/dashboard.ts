import { z } from "zod";
import type { AccessScope } from "../../connected-apps/access";
import { teamPersonSchema, teamWorkItemSchema, teamWorkSchema } from "../../dashboard/replies";
import { readPage, readPageOf, recordInput } from "../paging";

export const dashboardReads = {
  list_team_work: "team_work:read",
} as const satisfies Record<string, AccessScope>;

export const teamWorkInput = z.strictObject({
  page: readPage,
  personId: recordInput.shape.id.optional(),
});

const people = z.array(teamPersonSchema.omit({ photoUrl: true }));
const [phase, content, inquiry, report] = teamWorkItemSchema.options;
export const teamWorkOutput = readPageOf(
  z.discriminatedUnion("type", [
    phase.extend({ people }),
    content.extend({ people }),
    inquiry.extend({ people }),
    report.extend({ people }),
  ]),
).extend({ counts: teamWorkSchema.shape.counts });
