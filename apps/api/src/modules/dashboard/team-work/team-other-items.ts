import type { TeamPerson, TeamWorkItem } from "@cpsdesk/contracts";
import { photoUrlOf } from "../../photos/photo-url";
import { isOverdue } from "../work-order";
import type { TeamLeadRow, TeamPostPartRow, TeamPostRow } from "./team-other-tasks.repository";
import { teamStatus } from "./team-status";

/*
 * Posts and new leads as team tasks. Narrowed to one person, a post stands
 * where that person's part stands, as a phase does.
 */

const personOf = (
  row: Omit<TeamPostPartRow, "postId" | "status">,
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
  const byPost = new Map<string, TeamPerson[]>();
  for (const part of parts) {
    byPost.set(part.postId, [...(byPost.get(part.postId) ?? []), personOf(part, part.status)]);
  }
  return posts
    .map((post) => ({ post, people: byPost.get(post.postId) ?? [] }))
    .filter(({ people }) => people.length > 0)
    .filter(({ people }) => !person || people.some((p) => p.userId === person))
    .map(({ post, people }) => {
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
