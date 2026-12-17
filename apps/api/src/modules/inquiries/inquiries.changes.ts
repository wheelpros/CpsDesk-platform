import { Injectable } from "@nestjs/common";
import { change } from "../mcp/changes/change";
import { InquiriesService } from "./manage/inquiries.service";

@Injectable()
export class InquiryChanges {
  constructor(private readonly inquiries: InquiriesService) {}
  tools() {
    return [
      change(
        "update_inquiry",
        "Replace an inquiry, including whether it accepts answers.",
        async ({ agency, user, actor }, { id, ...input }) => {
          const before = await this.inquiries.open(agency.id, user, id);
          await this.inquiries.checkInput(agency, input, before.closesOn);
          return {
            state: before,
            names: { [before.id]: before.title },
            apply: async () =>
              (
                await this.inquiries.update(
                  agency,
                  user,
                  id,
                  { ...input, version: before.version },
                  actor,
                )
              ).id,
          };
        },
      ),
      change(
        "create_inquiry_draft",
        "Create a closed inquiry. Set takingAnswers to false.",
        async ({ agency, user, actor }, input) => {
          await this.inquiries.checkInput(agency, input, null);
          return {
            state: input.ownerUserId,
            apply: async () => (await this.inquiries.create(agency, user, input, actor)).id,
          };
        },
      ),
    ];
  }
}
