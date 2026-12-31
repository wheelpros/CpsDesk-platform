import { z } from "zod";
import { contractsSearchSchema } from "@/features/contracts/list/filters/contracts-search";

export const DOCUMENT_TABS = ["files", "contracts"] as const;
export type DocumentTab = (typeof DOCUMENT_TABS)[number];

/** Without a tab the page opens on Files. Contracts keep their filters beside it. */
export const documentsSearchSchema = contractsSearchSchema.extend({
  tab: z.enum(DOCUMENT_TABS).optional().catch(undefined),
});
