import { noticeMetadata, scheduleInput } from "@cpsdesk/contracts";
import type {
  StaffAccessService,
  StaffConnection,
} from "../../connected-apps/access/staff-access.service";
import type { MetadataService } from "./metadata.service";
export class NotificationReads {
  constructor(
    private readonly access: StaffAccessService,
    private readonly notices: MetadataService,
  ) {}
  async list(connection: StaffConnection, input: unknown) {
    const { id } = await this.access.viewer(connection, "list_my_notifications");
    const { page } = scheduleInput.parse(input);
    return noticeMetadata.parse(await this.notices.page(connection.agencyId, id, page));
  }
}
