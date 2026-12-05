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
import type { UserRow } from "../../../core/auth/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { messageOf, type ThreadContext } from "./message-view";
import { MessageWritesRepository, type OwnChange } from "./message-writes.repository";
import { ThreadContextService } from "./thread-context.service";
import { ThreadRepository, type MessageRow } from "./thread.repository";

const READ_ONLY = "This chat is read-only now.";
const TOO_LATE = `A message can only be changed for ${MESSAGE_EDIT_WINDOW_MINUTES} minutes after it's sent.`;

/** Sending, and the sender's own edits and deletes within the window. */
@Injectable()
export class MessageWritesService {
  constructor(
    private readonly contexts: ThreadContextService,
    private readonly writes: MessageWritesRepository,
    private readonly thread: ThreadRepository,
  ) {}

  async send(
    agencyId: string,
    user: UserRow,
    chatId: string,
    input: SendMessage,
  ): Promise<Message> {
    const { context } = await this.writable(agencyId, user, chatId);
    if (input.link) throw new BadRequestException("Links to portal items aren't available yet.");
    const outcome = await this.writes.send(agencyId, {
      chatId: context.chat.id,
      side: context.side,
      sender: { id: user.id, name: user.name },
      body: input.body,
      replyToId: input.replyToId,
      clientRef: input.clientRef,
    });
    if (outcome.kind === "bad_reply")
      throw new BadRequestException("That message isn't in this chat.");
    return this.viewOf(agencyId, outcome.message, context);
  }

  async edit(
    agencyId: string,
    user: UserRow,
    ids: { chatId: string; messageId: string },
    input: EditMessage,
  ): Promise<Message> {
    const { context } = await this.writable(agencyId, user, ids.chatId);
    const change = await this.ownChange(agencyId, user, context, ids.messageId);
    const edited = await this.writes.edit(agencyId, change, input.body);
    if (!edited) throw new ConflictException(TOO_LATE);
    return this.viewOf(agencyId, edited, context);
  }

  async delete(
    agencyId: string,
    user: UserRow,
    ids: { chatId: string; messageId: string },
  ): Promise<Message> {
    const { context } = await this.writable(agencyId, user, ids.chatId);
    const change = await this.ownChange(agencyId, user, context, ids.messageId);
    const deleted = await this.writes.delete(agencyId, change);
    if (!deleted) throw new ConflictException(TOO_LATE);
    return this.viewOf(agencyId, deleted, context);
  }

  private async writable(agencyId: string, user: UserRow, chatId: string) {
    const opened = await this.contexts.open(agencyId, user, chatId);
    if (!opened.context.writable) throw new ForbiddenException(READ_ONLY);
    return opened;
  }

  /** Someone else's message, or one that isn't there, is the same 404. */
  private async ownChange(
    agencyId: string,
    user: UserRow,
    context: ThreadContext,
    messageId: string,
  ): Promise<OwnChange> {
    const message = isUuid(messageId)
      ? await this.thread.message(agencyId, context.chat.id, messageId)
      : null;
    if (!message || message.senderUserId !== user.id) throw notFound();
    return {
      chatId: context.chat.id,
      messageId,
      senderId: user.id,
      windowMinutes: MESSAGE_EDIT_WINDOW_MINUTES,
    };
  }

  /** The message as the sender now sees it, with the quoted one if it replies. */
  private async viewOf(
    agencyId: string,
    message: MessageRow,
    context: ThreadContext,
  ): Promise<Message> {
    const replyTo = message.replyToId
      ? await this.thread.message(agencyId, context.chat.id, message.replyToId)
      : null;
    return messageOf(
      {
        message,
        replyTo: replyTo && {
          id: replyTo.id,
          senderName: replyTo.senderName,
          body: replyTo.body,
          deleted: replyTo.deletedAt !== null,
        },
      },
      { ...context, now: new Date() },
    );
  }
}
