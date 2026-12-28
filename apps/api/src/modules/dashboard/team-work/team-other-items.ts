import { POST_INPUTS, type TeamPerson, type TeamWorkItem } from "@cpsdesk/contracts";
import { photoUrlOf } from "../../photos/photo-url";
import { isOverdue } from "../work-order";
import type { TeamLeadRow, TeamPostPartRow, TeamPostRow } from "./team-other-tasks.repository";
import { missingFrom } from "./team-missing";
import { teamStatus } from "./team-status";

/*
 * Posts and new leads as team tasks. Narrowed to one person, a post stands
 * where that person's part stands, as a phase does.
 */

const personOf = (
  row: Omit<TeamPostPartRow, "postId" | "status" | "missing">,
  status: TeamPerson["status"],
) => ({
  userId: row.userId,
  name: row.name,
  photoUrl: photoUrlOf(row.userId, row.photoSha256),
  status,
});

export function postItems(
  posts: readonly TeamPostRow[],
  parts: readonly TeamPostPartRow[],
  person: string | undefined,
  today: string,
): TeamWorkItem[] {
  const byPost = new Map<string, TeamPostPartRow[]>();
  for (const part of parts) byPost.set(part.postId, [...(byPost.get(part.postId) ?? []), part]);
  return posts
    .map((post) => ({ post, team: byPost.get(post.postId) ?? [] }))
    .filter(({ team }) => team.length > 0)
    .filter(({ team }) => !person || team.some((part) => part.userId === person))
    .map(({ post, team }) => {
      const people = team.map((part) => personOf(part, part.status));
      const own = person ? people.find((p) => p.userId === person)?.status : undefined;
      const status =
        own ??
        teamStatus(
          people.map((p) => p.status),
          false,
        );
      return {
        type: "content" as const,
        ...post,
        status,
        overdue: isOverdue(status, post.dueDate, today),
        missing: missingFrom(POST_INPUTS, team, person),
        people,
      };
    });
}

export function leadItems(
  leads: readonly TeamLeadRow[],
  person: string | undefined,
): TeamWorkItem[] {
  return leads
    .filter((lead) => !person || lead.owner.userId === person)
    .map(({ owner, ...lead }) => ({
      type: "inquiry" as const,
      ...lead,
      dueDate: null,
      status: "todo" as const,
      overdue: false,
      people: [personOf(owner, "todo")],
    }));
}

/** The people on posts and owning leads, for the person filter. */
export const otherPeople = (parts: readonly TeamPostPartRow[], leads: readonly TeamLeadRow[]) => [
  ...parts,
  ...leads.map((lead) => lead.owner),
];
