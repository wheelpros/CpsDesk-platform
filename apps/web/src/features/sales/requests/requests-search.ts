import { DEMO_REQUEST_STATUSES } from "@cpsdesk/contracts";
import { z } from "zod";

/** The list's filter, search and page as they sit in the address, so a reload or Back keeps them. */
export const requestsSearchSchema = z.object({
  q: z.string().max(100).optional().catch(undefined),
  status: z.enum(DEMO_REQUEST_STATUSES).optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
});
export type RequestsSearch = z.infer<typeof requestsSearchSchema>;
