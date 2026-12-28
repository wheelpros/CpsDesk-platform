import { ForbiddenException, Inject, Injectable, type OnModuleInit } from "@nestjs/common";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../config";
import { agencyNameIn } from "../../../core/auth/account-tokens/agency-name";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { DelayedJobs } from "../../../core/jobs/delayed-jobs";
import { MailService } from "../../../core/mail/mail.service";
import { ChatPartiesRepository } from "../access/chat-parties.repository";
import { MessagingViewerService } from "../access/messaging-viewer";
import { counterpartOf, isReadOnly, sideOf } from "../access/chat-rules";
import { marksOf } from "../chats/chat-marks";
import { ChatsService } from "../chats/chats.service";
import { MessageSettingsRepository, type DigestSettings } from "./message-settings.repository";
import { unreadDigestEmail } from "./unread-digest.email";

const QUEUE = "unread-digest";
/** Long enough to read a message in the portal first; short enough to still matter. */
export const UNREAD_DIGEST_DELAY_MS = 15 * 60 * 1000;

/** Emailed already, and not back in the portal since. */
function awaitsVisit({ lastEmailedAt, lastSeenAt }: DigestSettings): boolean {
  if (!lastEmailedAt) return false;
  return !lastSeenAt || lastSeenAt <= lastEmailedAt;
}

export interface DigestJob {
  agencyId: string;
  userId: string;
}

/**
 * One email per person about messages they haven't read: 15 minutes after a
 * new one, if it is still unread then. After an email, the next waits until
 * they have been back in the portal and something new has arrived since.
 */
@Injectable()
export class UnreadDigestService implements OnModuleInit {
  constructor(
    private readonly jobs: DelayedJobs,
    private readonly settings: MessageSettingsRepository,
    private readonly parties: ChatPartiesRepository,
    private readonly viewers: MessagingViewerService,
    private readonly chats: ChatsService,
    private readonly mail: MailService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  onModuleInit(): void {
    this.jobs.handle<DigestJob>(QUEUE, (job) => this.send(job));
  }

  async queue(agencyId: string, userIds: string[]): Promise<void> {
    await Promise.all(
      userIds.map((userId) =>
        this.jobs.schedule(
          QUEUE,
          `${agencyId}.${userId}`,
          { agencyId, userId },
          UNREAD_DIGEST_DELAY_MS,
        ),
      ),
    );
  }

  async send({ agencyId, userId }: DigestJob): Promise<void> {
    const settings = await this.settings.of(agencyId, userId);
    if (!settings.emailUnread || awaitsVisit(settings)) return;
    const user = await this.parties.user(agencyId, userId);
    if (!user || user.status !== "active") return;
    const unread = await this.unreadChats(agencyId, user);
    if (!unread.length) return;
    const newest = Math.max(...unread.map((chat) => chat.at));
    if (settings.lastEmailedAt && newest <= settings.lastEmailedAt.getTime()) return;

    const agency = await this.settings.agency(agencyId);
    if (!agency) return;
    const locale = user.locale ?? agency.defaultLocale;
    this.mail.sendInBackground(
      agency.id,
      unreadDigestEmail({
        locale,
        brand: { name: agencyNameIn(agency, locale), color: agency.brandColor },
        to: user.email,
        chats: unread,
        url: webUrlOf(this.config, agency.subdomain, "/messages"),
      }),
    );
    await this.settings.save(agencyId, userId, { lastEmailedAt: new Date() });
  }

  /** Chats with unread messages and notifications on, the latest first. */
  private async unreadChats(agencyId: string, user: UserRow) {
    try {
      const viewer = await this.viewers.of(agencyId, user);
      const listed = await this.chats.listed(agencyId, viewer);
      return listed.flatMap(({ chat, mutedUntil, last, parties }) => {
        if (!last || mutedUntil || isReadOnly(parties)) return [];
        const unread = chat.lastSeq - marksOf(chat, sideOf(parties, viewer)!).read;
        if (!unread) return [];
        return [
          { name: counterpartOf(parties, viewer).name, unread, at: last.createdAt.getTime() },
        ];
      });
    } catch (error) {
      // No longer uses Messages.
      if (error instanceof ForbiddenException) return [];
      throw error;
    }
  }
}
