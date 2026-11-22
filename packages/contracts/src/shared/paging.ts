import { z } from "zod";

/** Lists that page show ten rows at a time, as the original portal did. */
export const PAGE_SIZE = 10;

/** ?page=&search= on a paged list. */
export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
  search: z.string().trim().max(150).optional(),
});
export type PageQuery = z.infer<typeof pageQuerySchema>;

export const pageOf = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
  });

export const listOf = <T extends z.ZodType>(item: T) => z.object({ items: z.array(item) });
