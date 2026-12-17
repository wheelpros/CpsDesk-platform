import { Injectable } from "@nestjs/common";
import { readRecord, announcementOutput } from "@cpsdesk/contracts";
import { readTool } from "../mcp/registry/read-tool";
import { AnnouncementsService } from "./announcements.service";

@Injectable()
export class AnnouncementReads {
  constructor(private readonly announcements: AnnouncementsService) {}

  tools() {
    return [
      readTool(
        "get_announcement",
        "Read an announcement you sent or received. Use the announcementId from your notifications.",
        readRecord,
        announcementOutput,
        (p, q) => this.announcements.message(p.agencyId, p.userId, q.id),
      ),
    ];
  }
}
