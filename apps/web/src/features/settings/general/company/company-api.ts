import {
  companyDetailsSchema,
  type CompanyDetails,
  type UpdateCompanyDetailsInput,
} from "@cpsdesk/contracts";
import { queryOptions } from "@tanstack/react-query";
import { request, send } from "@/shared/lib/api";

const COMPANY = "/settings/company";

export const companyApi = {
  details: (): Promise<CompanyDetails> => request(companyDetailsSchema, COMPANY),
  save: (input: UpdateCompanyDetailsInput): Promise<CompanyDetails> =>
    request(companyDetailsSchema, COMPANY, send("PUT", input)),
};

export const companyQuery = queryOptions({
  queryKey: ["settings", "company"],
  queryFn: companyApi.details,
});
