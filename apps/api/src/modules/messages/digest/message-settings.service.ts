import { Injectable } from "@nestjs/common";
import type { MessageSettings, MessageSettingsInput } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { MessagingViewerService } from "../access/messaging-viewer";
import { MessageSettingsRepository } from "./message-settings.repository";

/** A person's own Messages settings: for now, whether unread messages are emailed. */
@Injectable()
export class MessageSettingsService {
  constructor(
    private readonly viewers: MessagingViewerService,
    private readonly settings: MessageSettingsRepository,
  ) {}

  async get(agencyId: string, user: UserRow): Promise<MessageSettings> {
    const viewer = await this.viewers.of(agencyId, user);
    const { emailUnread } = await this.settings.of(agencyId, viewer.id);
    return { emailUnread };
  }

  async update(
    agencyId: string,
    user: UserRow,
    input: MessageSettingsInput,
  ): Promise<MessageSettings> {
    const viewer = await this.viewers.of(agencyId, user);
    await this.settings.save(agencyId, viewer.id, { emailUnread: input.emailUnread });
    return { emailUnread: input.emailUnread };
  }
}
