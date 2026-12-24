import { Injectable } from "@nestjs/common";
import { reportTemplatesInput, reportTemplatesOutput } from "@cpsdesk/contracts";
import { pageOfItems } from "../../../core/http/paging";
import { StaffAccessService } from "../../connected-apps/access/staff-access.service";
import { readTool } from "../../mcp/registry/read-tool";
import { ReportTemplatesService } from "./report-templates.service";

@Injectable()
export class ReportTemplateReads {
  constructor(
    private readonly access: StaffAccessService,
    private readonly templates: ReportTemplatesService,
  ) {}

  tools() {
    return [
      readTool(
        "list_report_templates",
        "List the agency's activity report templates and their activities.",
        reportTemplatesInput,
        reportTemplatesOutput,
        async (p, { page }) => {
          const person = await this.access.person(p, "report_requests:write");
          return pageOfItems((await this.templates.list(p.agencyId, person)).items, page);
        },
      ),
    ];
  }
}
