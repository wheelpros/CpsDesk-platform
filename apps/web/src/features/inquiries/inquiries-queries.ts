import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { inquiriesApi, type InquiryListQuery, type LeadListQuery } from "./inquiries-api";

/** Every inquiry and lead query starts with this key, so one invalidation refreshes them all. */
export const INQUIRIES = ["inquiries"] as const;

export const inquiryPageQuery = (query: InquiryListQuery) =>
  queryOptions({
    queryKey: [...INQUIRIES, "page", query],
    queryFn: () => inquiriesApi.page(query),
    placeholderData: keepPreviousData,
  });

export const inquiryOwnersQuery = queryOptions({
  queryKey: [...INQUIRIES, "owners"],
  queryFn: inquiriesApi.owners,
});

export const inquiryQuery = (id: string) =>
  queryOptions({ queryKey: [...INQUIRIES, "inquiry", id], queryFn: () => inquiriesApi.get(id) });

export const leadPageQuery = (query: LeadListQuery) =>
  queryOptions({
    queryKey: [...INQUIRIES, "leads", query],
    queryFn: () => inquiriesApi.leads(query),
    placeholderData: keepPreviousData,
  });

export const leadQuery = (id: string) =>
  queryOptions({ queryKey: [...INQUIRIES, "lead", id], queryFn: () => inquiriesApi.lead(id) });
