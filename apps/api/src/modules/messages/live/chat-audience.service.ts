import { Injectable } from "@nestjs/common";
import { DIRECTOR_ROLE } from "@cpsdesk/permissions";
import { ChatPartiesRepository } from "../access/chat-parties.repository";
import { canSee, type ChatPerson, type ChatSide } from "../access/chat-rules";
import type { MessagingViewer } from "../access/messaging-viewer";
import type { ChatRecord } from "../chats/chats.repository";

export interface Recipient {
  side: ChatSide;
  viewer: MessagingViewer;
}

const staffViewer = (person: ChatPerson): MessagingViewer => ({
  kind: "staff",
  id: person.id,
  name: person.name,
  isDirector: person.role === DIRECTOR_ROLE,
});

/** The people who see a chat right now: one on each side, if they may. */
@Injectable()
export class ChatAudienceService {
  constructor(private readonly parties: ChatPartiesRepository) {}

  async of(agencyId: string, record: ChatRecord): Promise<Recipient[]> {
    const { parties } = record;
    const sideB = parties.peer ? staffViewer(parties.peer) : await this.ownerOf(agencyId, record);
    const candidates: Recipient[] = [
      { side: "a", viewer: staffViewer(parties.staff) },
      ...(sideB ? [{ side: "b" as const, viewer: sideB }] : []),
    ];
    return candidates.filter((recipient) => canSee(parties, recipient.viewer));
  }

  private async ownerOf(agencyId: string, record: ChatRecord): Promise<MessagingViewer | null> {
    const client = record.parties.client;
    const ownerId = client ? await this.parties.ownerOf(agencyId, client.id) : null;
    if (!client || !ownerId) return null;
    return { kind: "client", id: ownerId, name: client.name, clientAccountId: client.id };
  }
}
