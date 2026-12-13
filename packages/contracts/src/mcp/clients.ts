import { z } from "zod";
import { COMPANY_NAME_MAX_LENGTH } from "../clients/limits";
import { pageQuerySchema } from "../shared/paging";
import { readPage, readPageOf, recordInput } from "./paging";

const company = z.strictObject({
  id: z.uuid(),
  name: z.string().min(1).max(COMPANY_NAME_MAX_LENGTH),
});

export const searchClientsInput = z.strictObject({
  page: readPage,
  search: pageQuerySchema.shape.search,
});

export const searchClientsOutput = readPageOf(company);
export const clientOverviewInput = recordInput;
export const clientOverviewOutput = company.extend({ createdAt: z.iso.datetime() });
