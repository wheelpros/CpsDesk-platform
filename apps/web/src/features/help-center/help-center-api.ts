import { helpArticleListSchema } from "@cpsdesk/contracts";
import { queryOptions } from "@tanstack/react-query";
import { request } from "@/shared/lib/api";

export const helpArticlesQuery = queryOptions({
  queryKey: ["help-center"],
  queryFn: () => request(helpArticleListSchema, "/help-center"),
});
