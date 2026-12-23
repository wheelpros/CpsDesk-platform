import { Injectable } from "@nestjs/common";
import {
  announcementOutput,
  readRecord,
  scheduleInput,
  sentAnnouncementsOutput,
} from "@cpsdesk/contracts";
import type { StaffPrincipal } from "../mcp/access/principal";
import { readTool } from "../mcp/registry/read-tool";
import type { AnnouncementManager } from "./announcement-manager";
import { AnnouncementsService } from "./announcements.service";
import { SentAnnouncementsService } from "./sent/sent-announcements.service";

const viewerOf = (p: StaffPrincipal): AnnouncementManager => ({
  id: p.userId,
  director: p.directorFor?.("announcements:read") ?? false,
});

@Injectable()
export class AnnouncementReads {
  constructor(
    private readonly announcements: AnnouncementsService,
    private readonly sent: SentAnnouncementsService,
  ) {}

  tools() {
    return [
      readTool(
        "get_announcement",
        "Read an announcement you sent or received. Use the announcementId from your notifications, or an ID from list_sent_announcements.",
        readRecord,
        announcementOutput,
        (p, q) => this.announcements.message(p.agencyId, viewerOf(p), q.id),
      ),
      readTool(
        "list_sent_announcements",
        "List the announcements you sent, newest first. A Director sees everyone's.",
        scheduleInput,
        sentAnnouncementsOutput,
        (p, q) => this.sentPage(p, q.page),
        (holds) => holds.has("announcements.send"),
      ),
    ];
  }

  private async sentPage(p: StaffPrincipal, page: number) {
    const { items, ...paging } = await this.sent.page(p.agencyId, viewerOf(p), page);
    return {
      ...paging,
      items: items.map((item) => ({
        id: item.id,
        audience: item.audience,
        title: item.title,
        sentBy: item.sentBy,
        createdAt: item.createdAt,
        editedAt: item.editedAt,
        recipients: item.recipients,
        alsoByEmail: item.emailed,
      })),
    };
  }
}
