import { Injectable } from "@nestjs/common";
import { change } from "../mcp/changes/change";
import { InquiriesService } from "./manage/inquiries.service";

@Injectable()
export class InquiryChanges {
  constructor(private readonly inquiries: InquiriesService) {}
  tools() {
    return [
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
