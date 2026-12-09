import {
  publicInquirySchema,
  publicLeadReceiptSchema,
  type PublicInquiry,
  type PublicLead,
  type PublicLeadReceipt,
} from "@cpsdesk/contracts";
import { request, send } from "@/shared/lib/api";

const path = (slug: string) => `/public/inquiries/${encodeURIComponent(slug)}`;

/** The public form behind an inquiry's link: no account needed. */
export const publicInquiryApi = {
  view: (slug: string): Promise<PublicInquiry> => request(publicInquirySchema, path(slug)),
  submit: (slug: string, lead: PublicLead): Promise<PublicLeadReceipt> =>
    request(publicLeadReceiptSchema, `${path(slug)}/leads`, send("POST", lead)),
};
