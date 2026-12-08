import { Injectable } from "@nestjs/common";
import type { ChatContact, OpenChat } from "@cpsdesk/contracts";
import { DIRECTOR_ROLE } from "@cpsdesk/permissions";
import { photoUrlOf } from "../../photos/photo-url";
import type {
  ClientMessagingViewer,
  MessagingViewer,
  StaffMessagingViewer,
} from "../access/messaging-viewer";
import { ChatPartiesRepository } from "../access/chat-parties.repository";
import { canSee, type ChatPerson } from "../access/chat-rules";
import { counterpartFor } from "./chat-summary";
import { ChatsRepository, type ChatKey } from "./chats.repository";

type Contact = Omit<ChatContact, "chatId">;

/**
 * Who may start a chat with whom. Staff: any active colleague, and the
 * clients they answer (every client for the Director, their own for an
 * account manager). A client's owner: the Director and their account manager.
 */
@Injectable()
export class ChatContactsService {
  constructor(
    private readonly parties: ChatPartiesRepository,
    private readonly chats: ChatsRepository,
  ) {}

  async list(agencyId: string, viewer: MessagingViewer): Promise<ChatContact[]> {
    const [contacts, records] = await Promise.all([
      viewer.kind === "staff" ? this.ofStaff(agencyId, viewer) : this.ofClient(agencyId, viewer),
      this.chats.involving(agencyId, viewer),
    ]);
    const chatIds = new Map(
      records
        .filter((record) => canSee(record.parties, viewer))
        .map((record) => {
          const other = counterpartFor(record.parties, viewer);
          return [other.userId ?? other.clientId, record.chat.id] as const;
        }),
    );
    return contacts.map((c) => ({ ...c, chatId: chatIds.get(c.userId ?? c.clientId) ?? null }));
  }

  /** Where a chat with this contact lives, or null when the viewer may not start one. */
  async keyFor(
    agencyId: string,
    viewer: MessagingViewer,
    input: OpenChat,
  ): Promise<ChatKey | null> {
    if (viewer.kind === "client") return this.clientKey(agencyId, viewer, input);
    if (input.kind === "client") return this.staffClientKey(agencyId, viewer, input.clientId);
    if (input.userId === viewer.id) return null;
    const person = await this.parties.activeStaff(agencyId, input.userId);
    return person ? { kind: "staff", userIds: [viewer.id, person.id] } : null;
  }

  private async ofStaff(agencyId: string, viewer: StaffMessagingViewer): Promise<Contact[]> {
    const [colleagues, clients] = await Promise.all([
      this.parties.colleaguesOf(agencyId, viewer.id),
      this.parties.clientsAnsweredBy(agencyId, viewer),
    ]);
    return [
      ...colleagues.map((person) =>
        personContact(person, person.role === DIRECTOR_ROLE ? "director" : "colleague"),
      ),
      ...clients.map((client): Contact => ({
        role: "client",
        name: client.name,
        userId: null,
        clientId: client.id,
        photoUrl: null,
      })),
    ];
  }

  private async ofClient(agencyId: string, viewer: ClientMessagingViewer): Promise<Contact[]> {
    const [director, manager] = await this.answerersOf(agencyId, viewer.clientAccountId);
    return [
      ...(director ? [personContact(director, "director")] : []),
      ...(manager ? [personContact(manager, "account_manager")] : []),
    ];
  }

  private async clientKey(
    agencyId: string,
    viewer: ClientMessagingViewer,
    input: OpenChat,
  ): Promise<ChatKey | null> {
    if (input.kind !== "person") return null;
    const answerers = await this.answerersOf(agencyId, viewer.clientAccountId);
    if (!answerers.some((person) => person?.id === input.userId)) return null;
    return { kind: "client", staffUserId: input.userId, clientAccountId: viewer.clientAccountId };
  }

  private async staffClientKey(
    agencyId: string,
    viewer: StaffMessagingViewer,
    clientId: string,
  ): Promise<ChatKey | null> {
    const exists = (await this.parties.clientName(agencyId, clientId)) !== null;
    const answers =
      viewer.isDirector || (await this.parties.managerOf(agencyId, clientId)) === viewer.id;
    return exists && answers
      ? { kind: "client", staffUserId: viewer.id, clientAccountId: clientId }
      : null;
  }

  /** The Director, and the client's account manager when it's someone else. */
  private async answerersOf(
    agencyId: string,
    clientAccountId: string,
  ): Promise<[ChatPerson | null, ChatPerson | null]> {
    const [director, managerId] = await Promise.all([
      this.parties.director(agencyId),
      this.parties.managerOf(agencyId, clientAccountId),
    ]);
    const manager =
      managerId && managerId !== director?.id
        ? await this.parties.activeStaff(agencyId, managerId)
        : null;
    return [director, manager];
  }
}

function personContact(person: ChatPerson, role: Contact["role"]): Contact {
  return {
    role,
    name: person.name,
    userId: person.id,
    clientId: null,
    photoUrl: photoUrlOf(person.id, person.photoSha256),
  };
}
