import type { ChatCounterpart } from "@cpsdesk/contracts";
import { DIRECTOR_ROLE } from "@cpsdesk/permissions";
import type { MessagingViewer } from "./messaging-viewer";

export interface ChatPerson {
  id: string;
  name: string;
  role: string | null;
  active: boolean;
  photoSha256: string | null;
}

/**
 * Who a chat is between. Side A is a staff member; side B is either another
 * staff member (a staff chat) or a client company (a client chat).
 */
export interface ChatParties {
  kind: "staff" | "client";
  staff: ChatPerson;
  peer: ChatPerson | null;
  client: { id: string; name: string } | null;
  /** The client's account manager now; null in a staff chat, or when there is none. */
  managerId: string | null;
}

export type ChatSide = "a" | "b";

type StaffPart = "director" | "account_manager" | "former_account_manager";

/** The viewer's side of the chat, or null when it isn't theirs. */
export function sideOf(parties: ChatParties, viewer: MessagingViewer): ChatSide | null {
  if (viewer.kind === "client") {
    return parties.client?.id === viewer.clientAccountId ? "b" : null;
  }
  if (parties.staff.id === viewer.id) return "a";
  return parties.kind === "staff" && parties.peer?.id === viewer.id ? "b" : null;
}

export const otherSide = (side: ChatSide): ChatSide => (side === "a" ? "b" : "a");

function staffPart(parties: ChatParties): StaffPart {
  if (parties.staff.role === DIRECTOR_ROLE) return "director";
  return parties.staff.id === parties.managerId ? "account_manager" : "former_account_manager";
}

function partOf(parties: ChatParties, person: ChatPerson): ChatCounterpart["role"] {
  if (parties.kind === "client") return staffPart(parties);
  return person.role === DIRECTOR_ROLE ? "director" : "colleague";
}

/**
 * A client chat stays the staff member's only while they are the Director or
 * the client's account manager. A former manager's chat stays for the client
 * to read, under the manager's name.
 */
export function canSee(parties: ChatParties, viewer: MessagingViewer): boolean {
  const side = sideOf(parties, viewer);
  if (!side) return false;
  if (parties.kind === "staff" || side === "b") return true;
  // A connected app may have been approved before the staff member became Director.
  return (
    viewer.kind === "staff" &&
    (viewer.id === parties.managerId || (viewer.isDirector && parties.staff.role === DIRECTOR_ROLE))
  );
}

export function isReadOnly(parties: ChatParties): boolean {
  if (!parties.staff.active) return true;
  if (parties.kind === "staff") return !parties.peer?.active;
  return staffPart(parties) === "former_account_manager";
}

export function canWrite(parties: ChatParties, viewer: MessagingViewer): boolean {
  return canSee(parties, viewer) && !isReadOnly(parties);
}

/** The other side, as the viewer sees it. */
export function counterpartOf(
  parties: ChatParties,
  viewer: MessagingViewer,
): Omit<ChatCounterpart, "photoUrl"> & { photoSha256: string | null } {
  if (parties.kind === "client" && sideOf(parties, viewer) === "a") {
    const client = parties.client!;
    return {
      role: "client",
      name: client.name,
      userId: null,
      clientId: client.id,
      photoSha256: null,
    };
  }
  const person = sideOf(parties, viewer) === "a" ? parties.peer! : parties.staff;
  return {
    role: partOf(parties, person),
    name: person.name,
    userId: person.id,
    clientId: null,
    photoSha256: person.photoSha256,
  };
}
