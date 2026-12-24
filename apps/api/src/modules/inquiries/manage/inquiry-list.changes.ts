import { Injectable } from "@nestjs/common";
import { change } from "../../mcp/changes/change";
import { InquiriesService } from "./inquiries.service";

@Injectable()
export class InquiryListChanges {
  constructor(private readonly inquiries: InquiriesService) {}

  tools() {
    return [
      change(
        "mark_inquiry_read",
        "Mark every new lead of an inquiry as read for you.",
        async ({ agency, user }, { id }) => {
          const { title } = await this.inquiries.open(agency.id, user, id);
          return {
            state: title,
            names: { [id]: title },
            apply: async () => {
              await this.inquiries.markRead(agency.id, user, id);
              return id;
            },
          };
        },
      ),
      change(
        "duplicate_inquiry",
        "Copy an inquiry and its questions. The copy is closed and has no leads.",
        async ({ agency, user, actor }, { id }) => {
          const { title, version } = await this.inquiries.open(agency.id, user, id);
          return {
            state: version,
            names: { [id]: title },
            apply: async () => (await this.inquiries.duplicate(agency.id, user, id, actor)).id,
          };
        },
      ),
    ];
  }
}
