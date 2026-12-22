import type { ClientMember } from "@cpsdesk/contracts";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { notFound } from "../../core/http/not-found";
import type { ClientPersonRow, ClientRecord } from "./clients.repository";

/** An invitation nobody accepted yet can't be met or asked for anything. */
const hasJoined = ({ user, status }: ClientPersonRow) =>
  status === "active" && user.status === "active";

/** Everyone who has joined a client's account, the owner first. */
export function membersOf({ owner, people }: ClientRecord): ClientMember[] {
  return people
    .filter(hasJoined)
    .map(({ user }) => ({
      id: user.id,
      name: user.name,
      jobTitle: user.jobTitle,
      isOwner: user.id === owner?.user.id,
    }))
    .sort((a, b) => Number(b.isOwner) - Number(a.isOwner));
}

/** One of them, or the same 404 as someone who isn't there. */
export function memberOf({ people }: ClientRecord, id: string): UserRow {
  const found = people.find((person) => person.user.id === id && hasJoined(person));
  if (!found) throw notFound();
  return found.user;
}
