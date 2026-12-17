import { z } from "zod";
import { readPage, recordInput } from "./paging";

export const pageInput = z.strictObject({ page: readPage });
export const noInput = z.strictObject({});
export const searchInput = pageInput.extend({ search: z.string().trim().max(150).optional() });
export const noteOutput = z.strictObject({ note: z.string().nullable() });
export const weekInput = z.strictObject({
  from: z.iso.date(),
  clientId: recordInput.shape.id.optional(),
});
export const weekOutput = z.strictObject({
  from: z.iso.date(),
  to: z.iso.date(),
  completedPhases: z.int().nonnegative(),
});
