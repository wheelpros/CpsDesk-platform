import { Injectable } from "@nestjs/common";
import { DIRECTOR_ROLE } from "@cpsdesk/permissions";
import { MessageStaffService } from "../access/message-staff.service";
import { canWrite, type ChatPerson, type ChatSide } from "../access/chat-rules";
import type { MessagingViewer } from "../access/messaging-viewer";
import { ChatsRepository, type ChatRecord } from "../chats/chats.repository";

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
  constructor(
    private readonly chats: ChatsRepository,
    private readonly staff: MessageStaffService,
  ) {}

  /** After commit the member may already have been removed or the manager changed. */
  async of(agencyId: string, record: ChatRecord): Promise<Recipient[]> {
    const fresh = await this.chats.find(agencyId, record.chat.staffUserId, record.chat.id);
    if (!fresh) return [];
    await this.staff.checkAnswerers(agencyId, [fresh]);
    return this.participants(fresh);
  }

  participants({ parties }: ChatRecord): Recipient[] {
    const client = parties.client;
    const member = client?.member;
    const sideB: MessagingViewer | null = parties.peer
      ? staffViewer(parties.peer)
      : client && member?.active
        ? {
            kind: "client",
            id: member.id,
            name: member.name,
            clientAccountId: client.id,
            isOwner: member.isOwner,
          }
        : null;
    if (!sideB) return [];
    const candidates: Recipient[] = [
      { side: "a", viewer: staffViewer(parties.staff) },
      { side: "b", viewer: sideB },
    ];
    return candidates.filter((recipient) => canWrite(parties, recipient.viewer));
  }
}
