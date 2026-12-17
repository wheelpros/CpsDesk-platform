import { Injectable } from "@nestjs/common";
import {
  inquiryListInput,
  inquiryListOutput,
  inquiryOutput,
  leadListInput,
  leadListOutput,
  leadOutput,
  teamInput,
} from "@cpsdesk/contracts";
import { isUuid } from "../../core/http/not-found";
import { pageFrom, pageOfItems } from "../../core/http/paging";
import { readTool } from "../mcp/registry/read-tool";
import type { StaffPrincipal } from "../mcp/access/principal";
import { InquiriesService } from "./manage/inquiries.service";
import { LeadsService } from "./leads/leads.service";

// The page grants every reader access to the leads. Never request management controls.
const viewer = (p: StaffPrincipal) => ({
  id: p.userId,
  name: p.displayName,
  manages: false,
  makesClients: false,
});
@Injectable()
export class InquiryReads {
  constructor(
    private readonly inquiries: InquiriesService,
    private readonly leads: LeadsService,
  ) {}
  tools() {
    return [
      readTool(
        "list_inquiries",
        "Find staff inquiry forms by title or status.",
        inquiryListInput,
        inquiryListOutput,
        async (p, { search, ...q }) => {
          const { items, total } = await this.inquiries.listFor(p.agencyId, viewer(p), {
            ...q,
            q: search,
          });
          return pageFrom(items, total, q.page);
        },
      ),
      readTool(
        "get_inquiry_form",
        "Read one inquiry and a page of questions by ID.",
        teamInput,
        inquiryOutput,
        async (p, q) => {
          const form = await this.inquiries.visible(p.agencyId, viewer(p), q.id);
          return { ...form, questions: pageOfItems(form.questions, q.page) };
        },
      ),
      readTool(
        "list_inquiry_leads",
        "List leads by inquiry ID, status or inclusive submission dates in the agency time zone.",
        leadListInput,
        leadListOutput,
        async (p, { inquiryId: inquiry, status, page, from, to }) => {
          if (inquiry !== undefined && !isUuid(inquiry)) return pageFrom([], 0, page);
          const { items, total } = await this.leads.listFor(
            p.agencyId,
            viewer(p),
            { inquiry, status, page, workable: false },
            { from, to, timeZone: p.timeZone },
          );
          return pageFrom(items, total, page);
        },
      ),
      readTool(
        "get_inquiry_lead",
        "Read one lead and a page of answers by lead ID, excluding contact fields and notes.",
        teamInput,
        leadOutput,
        async (p, q) => {
          const lead = await this.leads.readFor(p.agencyId, viewer(p), q.id);
          return { ...lead, answers: pageOfItems(lead.answers, q.page) };
        },
      ),
    ];
  }
}
