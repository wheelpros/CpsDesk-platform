import { z } from "zod";
import { pageOf, pageQuerySchema } from "../shared/paging";

export const connectionQuery = pageQuerySchema.pick({ page: true }).strict();
export type ConnectionQuery = z.infer<typeof connectionQuery>;

export const connectionPage = pageOf(
  z.strictObject({
    id: z.uuid(),
    applicationId: z.string(),
    applicationName: z.string(),
    capabilities: z.tuple([z.literal("whoami")]),
    connectedAt: z.iso.datetime(),
    expiresAt: z.iso.datetime(),
  }),
);
export type ConnectionPage = z.infer<typeof connectionPage>;
