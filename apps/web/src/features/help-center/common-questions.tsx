import { PAGE_SIZE } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { pageOf } from "@/shared/lib/page-of";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/ui/accordion";
import { Card, CardHeader, CardTitle } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { helpArticlesQuery } from "./help-center-api";

/** The agency's own answers. Nothing at all until it has written some. */
export function CommonQuestions() {
  const { t } = useTranslation();
  const articles = useQuery(helpArticlesQuery);
  const [wanted, setPage] = useState(1);
  if (articles.data?.items.length === 0) return null;
  const items = articles.data?.items ?? [];
  const { rows, page } = pageOf(items, wanted);
  return (
    <Card aria-labelledby="help-questions">
      <CardHeader>
        <CardTitle id="help-questions">{t("helpCenter.questions")}</CardTitle>
      </CardHeader>
      {articles.isPending && <LoadingRows />}
      {articles.isError && (
        <LoadFailure error={articles.error} onRetry={() => void articles.refetch()} />
      )}
      <Accordion type="multiple" className="px-4 tablet:px-6">
        {rows.map(({ id, question, answer }) => (
          <AccordionItem key={id} value={id}>
            <AccordionTrigger className="py-4 text-[15px]">
              <bdi className="wrap-anywhere">{question}</bdi>
            </AccordionTrigger>
            <AccordionContent>
              <div
                className="rich-text pb-2 text-[14px] leading-relaxed wrap-anywhere"
                // Sanitised by the API on the way in.
                dangerouslySetInnerHTML={{ __html: answer }}
              />
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <ListPager
        page={page}
        pageSize={PAGE_SIZE}
        total={items.length}
        onPage={setPage}
        label={t("helpCenter.pager")}
      />
    </Card>
  );
}
