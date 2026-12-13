import { Injectable } from "@nestjs/common";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { ThreadContextService } from "../thread/thread-context.service";
import { MessageEventsService } from "./message-events.service";

/** Tells the other side of a chat that someone is typing, if they may write in it. */
@Injectable()
export class TypingService {
  constructor(
    private readonly contexts: ThreadContextService,
    private readonly events: MessageEventsService,
  ) {}

  async typing(agencyId: string, user: UserRow, chatId: string): Promise<void> {
    const { record, context } = await this.contexts.open(agencyId, user, chatId);
    if (!context.writable) return;
    await this.events.typing(agencyId, record, context.side, user.name);
  }
}
