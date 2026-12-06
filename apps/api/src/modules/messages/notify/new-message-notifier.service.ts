import { Injectable } from "@nestjs/common";
import type { ChatRecord } from "../chats/chats.repository";
import { UnreadDigestService } from "../digest/unread-digest.service";
import type { Recipient } from "../live/chat-audience.service";
import type { ThreadMessage } from "../thread/thread.repository";
import { NewMessagePushService } from "./push/new-message-push.service";

/** Beyond the live event: a push now for whoever is away, and an email later if it stays unread. */
@Injectable()
export class NewMessageNotifier {
  constructor(
    private readonly push: NewMessagePushService,
    private readonly digest: UnreadDigestService,
  ) {}

  async notify(agencyId: string, record: ChatRecord, item: ThreadMessage, to: Recipient[]) {
    await Promise.all([
      this.push.send(agencyId, record, item, to),
      this.digest.queue(
        agencyId,
        to.map((recipient) => recipient.viewer.id),
      ),
    ]);
  }
}
