import { describe, expect, it } from "vitest";
import {
  canSee,
  canWrite,
  counterpartOf,
  sideOf,
  type ChatParties,
  type ChatPerson,
} from "../../../../src/modules/messages/access/chat-rules";
import type {
  ClientMessagingViewer,
  StaffMessagingViewer,
} from "../../../../src/modules/messages/access/messaging-viewer";

const person = (id: string, role: ChatPerson["role"], active = true): ChatPerson => ({
  id,
  name: id,
  role,
  active,
  photoSha256: null,
});
const staff = (id: string, isDirector = false): StaffMessagingViewer => ({
  kind: "staff",
  id,
  name: id,
  isDirector,
});
const owner: ClientMessagingViewer = {
  kind: "client",
  id: "owner",
  name: "Owner",
  clientAccountId: "nile",
  isOwner: true,
};

const clientChat = (staffPerson: ChatPerson, managerId: string | null): ChatParties => ({
  kind: "client",
  staff: staffPerson,
  peer: null,
  client: {
    id: "nile",
    name: "Nile Prints",
    member: { ...person("owner", null), isOwner: true, jobTitle: null },
  },
  managerId,
});

describe("a client chat", () => {
  it("is the account manager's and the owner's while they manage the client", () => {
    const chat = clientChat(person("sara", "account_manager"), "sara");
    expect(sideOf(chat, staff("sara"))).toBe("a");
    expect(sideOf(chat, owner)).toBe("b");
    expect(canWrite(chat, staff("sara"))).toBe(true);
    expect(canWrite(chat, owner)).toBe(true);
    expect(counterpartOf(chat, owner).role).toBe("account_manager");
    expect(counterpartOf(chat, staff("sara"))).toMatchObject({ role: "client", clientId: "nile" });
  });

  it("stays read-only for the client once the manager changes, and leaves the old manager", () => {
    const chat = clientChat(person("sara", "account_manager"), "karim");
    expect(canSee(chat, staff("sara"))).toBe(false);
    expect(canSee(chat, owner)).toBe(true);
    expect(canWrite(chat, owner)).toBe(false);
    expect(counterpartOf(chat, owner).role).toBe("former_account_manager");
  });

  it("is the Director's own, whoever manages the client", () => {
    const chat = clientChat(person("dana", "director"), "sara");
    expect(canWrite(chat, staff("dana", true))).toBe(true);
    expect(canSee(chat, staff("dana", false))).toBe(false);
    expect(canSee(chat, staff("sara"))).toBe(false);
    expect(counterpartOf(chat, owner).role).toBe("director");
  });

  it("never grants access by ownership and keeps detached history read-only", () => {
    const chat = clientChat(person("sara", "account_manager"), "sara");
    expect(canSee(chat, { ...owner, id: "other" })).toBe(false);
    chat.client!.member = null;
    expect(canSee(chat, owner)).toBe(false);
    expect(canSee(chat, staff("sara"))).toBe(true);
    expect(canWrite(chat, staff("sara"))).toBe(false);
  });

  it("isn't another company's", () => {
    const chat = clientChat(person("sara", "account_manager"), "sara");
    expect(canSee(chat, { ...owner, clientAccountId: "falcon" })).toBe(false);
  });
});

describe("a staff chat", () => {
  const chat: ChatParties = {
    kind: "staff",
    staff: person("lina", "admin"),
    peer: person("omar", "super_admin"),
    client: null,
    managerId: null,
  };

  it("belongs to its two people only", () => {
    expect(sideOf(chat, staff("lina"))).toBe("a");
    expect(sideOf(chat, staff("omar"))).toBe("b");
    expect(canSee(chat, staff("sara"))).toBe(false);
    expect(canSee(chat, owner)).toBe(false);
    expect(counterpartOf(chat, staff("lina"))).toMatchObject({ role: "colleague", userId: "omar" });
  });

  it("can't take new messages once either person is deactivated", () => {
    const gone = { ...chat, peer: person("omar", "super_admin", false) };
    expect(canSee(gone, staff("lina"))).toBe(true);
    expect(canWrite(gone, staff("lina"))).toBe(false);
  });
});
