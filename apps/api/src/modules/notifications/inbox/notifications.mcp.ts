import { Injectable, ForbiddenException } from "@nestjs/common";
import { noticeMetadata, scheduleInput } from "@cpsdesk/contracts";
import { readTool } from "../../mcp/registry/read-tool";
import {
  StaffAccessService,
  type ReadContext,
} from "../../connected-apps/access/staff-access.service";
import { MetadataService } from "./metadata.service";

@Injectable()
export class NotificationReads {
  constructor(
    private readonly access: StaffAccessService,
    private readonly notices: MetadataService,
  ) {}

  tools() {
    return [
      readTool(
        "list_my_notifications",
        "List your project and calendar notifications without marking them read. Includes announcement IDs when separately approved.",
        scheduleInput,
        noticeMetadata,
        (p, q) => this.list(p, q),
      ),
    ];
  }

  async list(connection: ReadContext, input: unknown) {
    const reads = await this.access.forRead(connection);
    if (!reads.has("notifications:read")) throw new ForbiddenException();
    const announcements = reads.has("announcements:read");
    const { page } = scheduleInput.parse(input);
    return noticeMetadata.parse(
      await this.notices.page(connection.agencyId, connection.userId, page, announcements),
    );
  }
}
