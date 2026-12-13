import { z } from "zod";
import { COMPANY_NAME_MAX_LENGTH } from "../clients/limits";
import { PAGE_SIZE, pageOf, pageQuerySchema } from "../shared/paging";

const company = z.strictObject({
  id: z.uuid(),
  name: z.string().min(1).max(COMPANY_NAME_MAX_LENGTH),
});

export const searchClientsInput = z.strictObject({
  page: z.number().int().min(1).max(100_000).default(1),
  search: pageQuerySchema.shape.search,
});

export const searchClientsOutput = pageOf(company)
  .strict()
  .extend({
    items: z.array(company).max(PAGE_SIZE),
    pageSize: z.literal(PAGE_SIZE),
  });

// Let the domain return its uniform not-found response for malformed identifiers.
export const clientOverviewInput = z.strictObject({ id: z.string().max(256) });
export const clientOverviewOutput = company.extend({ createdAt: z.iso.datetime() });
