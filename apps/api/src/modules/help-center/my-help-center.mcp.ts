import { Injectable } from "@nestjs/common";
import {
  myHelpAnswerInput,
  myHelpAnswerOutput,
  myHelpCenterInput,
  myHelpCenterOutput,
} from "@cpsdesk/contracts";
import { pageOfItems } from "../../core/http/paging";
import { readTool } from "../mcp/registry/read-tool";
import { CompanyService } from "../settings/company/company.service";
import { HelpCenterService } from "./help-center.service";

/** The Help Center as a client reads it: never a hidden question. */
@Injectable()
export class MyHelpCenterReads {
  constructor(
    private readonly helpCenter: HelpCenterService,
    private readonly company: CompanyService,
  ) {}

  tools() {
    return [
      readTool(
        "my_help_center",
        "List the agency's Help Center questions, and its support email and WhatsApp number. get_my_help_answer reads an answer.",
        myHelpCenterInput,
        myHelpCenterOutput,
        async (p, { page }) => {
          const [{ items }, company] = await Promise.all([
            this.helpCenter.listArticles(p.agencyId),
            this.company.read(p.agencyId),
          ]);
          return {
            questions: pageOfItems(
              items.map(({ id, question }) => ({ id, question })),
              page,
            ),
            contact: { email: company.supportEmail, whatsapp: company.supportWhatsapp },
          };
        },
      ),
      readTool(
        "get_my_help_answer",
        "Read one Help Center question with its answer.",
        myHelpAnswerInput,
        myHelpAnswerOutput,
        (p, { id }) => this.helpCenter.article(p.agencyId, id),
      ),
    ];
  }
}
