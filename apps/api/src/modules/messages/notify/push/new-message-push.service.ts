import { Injectable } from "@nestjs/common";
import { DIGEST_COPY } from "../../digest/unread-digest.copy";
import { agencyNameIn } from "../../../../core/auth/account-tokens/agency-name";
import { ChatPartiesRepository } from "../../access/chat-parties.repository";
import { MessageSettingsRepository } from "../../digest/message-settings.repository";
import { PushDelivery } from "../../../../core/push/push-delivery";
import { PresenceTracker } from "../../../../core/realtime/presence";

import type { Recipient } from "../../live/chat-audience.service";

/**
 * A new message reaches the browsers of a recipient who isn't in the portal
 * right now; someone with it open gets a toast there instead.
 */
@Injectable()
export class NewMessagePushService {
  constructor(
    private readonly parties: ChatPartiesRepository,
    private readonly settings: MessageSettingsRepository,
    private readonly push: PushDelivery,
    private readonly presence: PresenceTracker,
  ) {}

  async send(agencyId: string, chatId: string, senderName: string, to: Recipient[]) {
    if (!this.push.enabled || !to.length) return;
    const online = await this.presence.onlineAmong(
      agencyId,
      to.map((r) => r.viewer.id),
    );
    const away = to.filter((r) => !online.has(r.viewer.id));
    if (!away.length) return;
    const agency = await this.settings.agency(agencyId);
    if (!agency) return;
    for (const { viewer } of away) {
      const user = await this.parties.user(agencyId, viewer.id);
      if (user?.status !== "active") continue;
      const locale = user.locale ?? agency.defaultLocale;
      await this.push.send(agencyId, [user.id], () => ({
        title: agencyNameIn(agency, locale),
        body: DIGEST_COPY[locale].from(senderName),
        url: `/messages?chat=${chatId}`,
        tag: chatId,
      }));
    }
  }
}
