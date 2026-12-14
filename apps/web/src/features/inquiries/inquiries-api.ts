import {
  inquiryDetailSchema,
  inquiryOwnersSchema,
  inquiryPageSchema,
  leadDetailSchema,
  leadPageSchema,
  type CreateInquiry,
  type InquiryDetail,
  type InquiryOwners,
  type InquiryPage,
  type InquiryStatus,
  type InviteClient,
  type LeadDetail,
  type LeadPage,
  type LeadStatus,
  type UpdateInquiry,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";
import { withParams } from "@/shared/lib/with-params";

export interface InquiryListQuery {
  page: number;
  q?: string;
  status?: InquiryStatus;
  owner?: string;
}

export interface LeadListQuery {
  page: number;
  q?: string;
  status?: LeadStatus;
  inquiry?: string;
  client?: string;
  owner?: string;
  workable?: boolean;
}

const nothing = z.null();
const inquiry = (id: string) => `/inquiries/${encodeURIComponent(id)}`;
const lead = (id: string) => `/inquiries/leads/${encodeURIComponent(id)}`;

/** Inquiries and their leads, as staff see them. */
export const inquiriesApi = {
  page: (query: InquiryListQuery): Promise<InquiryPage> =>
    request(inquiryPageSchema, withParams("/inquiries", { ...query })),
  owners: (): Promise<InquiryOwners> => request(inquiryOwnersSchema, "/inquiries/owners"),
  get: (id: string): Promise<InquiryDetail> => request(inquiryDetailSchema, inquiry(id)),
  create: (input: CreateInquiry): Promise<InquiryDetail> =>
    request(inquiryDetailSchema, "/inquiries", send("POST", input)),
  update: (id: string, input: UpdateInquiry): Promise<InquiryDetail> =>
    request(inquiryDetailSchema, inquiry(id), send("PUT", input)),
  setStatus: (id: string, status: InquiryStatus): Promise<InquiryDetail> =>
    request(inquiryDetailSchema, `${inquiry(id)}/status`, send("POST", { status })),
  duplicate: (id: string): Promise<InquiryDetail> =>
    request(inquiryDetailSchema, `${inquiry(id)}/duplicate`, send("POST")),
  markRead: (id: string) => request(nothing, `${inquiry(id)}/read`, send("POST")),
  delete: (id: string) => request(nothing, inquiry(id), send("DELETE")),
  exportUrl: (id: string) => `/api${inquiry(id)}/leads/export`,

  leads: (query: LeadListQuery): Promise<LeadPage> =>
    request(leadPageSchema, withParams("/inquiries/leads", { ...query })),
  lead: (id: string): Promise<LeadDetail> => request(leadDetailSchema, lead(id)),
  setLeadStatus: (id: string, status: Exclude<LeadStatus, "client">): Promise<LeadDetail> =>
    request(leadDetailSchema, `${lead(id)}/status`, send("POST", { status })),
  addNote: (id: string, body: string): Promise<LeadDetail> =>
    request(leadDetailSchema, `${lead(id)}/notes`, send("POST", { body })),
  makeClient: (id: string, input: InviteClient): Promise<LeadDetail> =>
    request(leadDetailSchema, `${lead(id)}/client`, send("POST", input)),
  deleteLead: (id: string) => request(nothing, lead(id), send("DELETE")),
};
