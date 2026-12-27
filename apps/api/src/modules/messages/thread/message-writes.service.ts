import { afterCommit } from "@cpsdesk/db";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import {
  MESSAGE_EDIT_WINDOW_MINUTES,
  type EditMessage,
  type Message,
  type SendMessage,
} from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { counterpartFor } from "../chats/chat-summary";
import type { ChatRecord } from "../chats/chats.repository";
import { MessageEventsService } from "../live/message-events.service";
import { MessageLinksService } from "../links/message-links.service";
import { MessageRenderService } from "./message-render.service";
import type { ThreadContext } from "./message-view";
import { MessageWritesRepository, type OwnChange } from "./message-writes.repository";
import { ThreadContextService } from "./thread-context.service";
import { ThreadRepository, type MessageRow, type ThreadMessage } from "./thread.repository";

const READ_ONLY = "This chat is read-only now.";
const TOO_LATE = `A message can only be changed for ${MESSAGE_EDIT_WINDOW_MINUTES} minutes after it's sent.`;

type MessageIds = { chatId: string; messageId: string };
type Changeable = { message: MessageRow; counterpart: string };
type Opened = { record: ChatRecord; context: ThreadContext };

/** Sending, and the sender's own edits and deletes within the window. */
@Injectable()
export class MessageWritesService {
  constructor(
    private readonly contexts: ThreadContextService,
    private readonly writes: MessageWritesRepository,
    private readonly thread: ThreadRepository,
    private readonly events: MessageEventsService,
    private readonly links: MessageLinksService,
    private readonly render: MessageRenderService,
  ) {}

  async send(
    agencyId: string,
    user: UserRow,
    chatId: string,
    input: SendMessage,
  ): Promise<Message> {
    const opened = await this.writable(agencyId, user, chatId);
    if (input.link) await this.links.check(agencyId, user, input.link);
    const outcome = await this.writes.send(agencyId, {
      chatId: opened.record.chat.id,
      side: opened.context.side,
      sender: { id: user.id, name: user.name },
      body: input.body,
      replyToId: input.replyToId,
      link: input.link,
      clientRef: input.clientRef,
    });
    if (outcome.kind === "detached") throw notFound();
    if (outcome.kind === "bad_reply") {
      throw new BadRequestException("That message isn't in this chat.");
    }
    const item = await this.withReply(agencyId, outcome.message);
    if (outcome.kind === "sent") {
      await afterCommit(() => this.events.created(agencyId, opened.record, item));
    }
    return this.render.one(agencyId, user, item, opened.context);
  }

  async edit(
    agencyId: string,
    user: UserRow,
    ids: MessageIds,
    input: EditMessage,
  ): Promise<Message> {
    const opened = await this.writable(agencyId, user, ids.chatId);
    const change = await this.ownChange(agencyId, user, opened, ids.messageId);
    const message = await this.writes.edit(agencyId, change, input.body);
    return this.changed(agencyId, user, opened, message);
  }

  async delete(agencyId: string, user: UserRow, ids: MessageIds): Promise<Message> {
    const opened = await this.writable(agencyId, user, ids.chatId);
    const change = await this.ownChange(agencyId, user, opened, ids.messageId);
    return this.changed(agencyId, user, opened, await this.writes.delete(agencyId, change));
  }

  /** The person's own message while it can still be changed. */
  async changeable(agencyId: string, user: UserRow, ids: MessageIds): Promise<Changeable> {
    const { record, context } = await this.writable(agencyId, user, ids.chatId);
    const message = await this.ownMessage(agencyId, user, record, ids.messageId);
    const age = Date.now() - message.createdAt.getTime();
    if (message.deletedAt || age > MESSAGE_EDIT_WINDOW_MINUTES * 60_000) {
      throw new ConflictException(TOO_LATE);
    }
    return { message, counterpart: counterpartFor(record.parties, context.viewer).name };
  }

  private async writable(agencyId: string, user: UserRow, chatId: string): Promise<Opened> {
    const opened = await this.contexts.open(agencyId, user, chatId);
    if (!opened.context.writable) throw new ForbiddenException(READ_ONLY);
    return opened;
  }

  /** Someone else's message, or one that isn't there, is the same 404. */
  private async ownMessage(
    agencyId: string,
    user: UserRow,
    record: ChatRecord,
    messageId: string,
  ): Promise<MessageRow> {
    const message = isUuid(messageId)
      ? await this.thread.message(agencyId, record.chat.id, messageId)
      : null;
    if (!message || message.senderUserId !== user.id) throw notFound();
    return message;
  }

  private async ownChange(
    agencyId: string,
    user: UserRow,
    { record }: Opened,
    messageId: string,
  ): Promise<OwnChange> {
    await this.ownMessage(agencyId, user, record, messageId);
    return {
      chatId: record.chat.id,
      messageId,
      senderId: user.id,
      windowMinutes: MESSAGE_EDIT_WINDOW_MINUTES,
    };
  }

  private async changed(
    agencyId: string,
    user: UserRow,
    opened: Opened,
    message: MessageRow | null,
  ): Promise<Message> {
    if (!message) throw new ConflictException(TOO_LATE);
    const item = await this.withReply(agencyId, message);
    await this.events.changed(agencyId, opened.record, item);
    return this.render.one(agencyId, user, item, { ...opened.context, now: new Date() });
  }

  private async withReply(agencyId: string, message: MessageRow): Promise<ThreadMessage> {
    const quoted = message.replyToId
      ? await this.thread.message(agencyId, message.chatId, message.replyToId)
      : null;
    return {
      message,
      replyTo: quoted && {
        id: quoted.id,
        senderName: quoted.senderName,
        body: quoted.body,
        deleted: quoted.deletedAt !== null,
      },
    };
  }
}
