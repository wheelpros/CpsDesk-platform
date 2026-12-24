import { z } from "zod";
import { PAGE_SIZE, pageOf } from "../shared/paging";

export const readPage = z.number().int().min(1).max(100_000).default(1);

// Let the domain return its uniform not-found response for malformed identifiers.
export const recordInput = z.strictObject({ id: z.string().max(256) });

/** Any text, so a malformed ID gets the same refusal as a missing one. */
export const recordId = z.string().max(128).describe("UUID");

export function readPageOf<T extends z.ZodType>(item: T) {
  return pageOf(item)
    .strict()
    .extend({
      items: z.array(item).max(PAGE_SIZE),
      pageSize: z.literal(PAGE_SIZE),
    });
}
