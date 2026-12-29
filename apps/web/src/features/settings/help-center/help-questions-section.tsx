import { MAX_HELP_QUESTIONS, PAGE_SIZE, type HelpQuestion } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { MessageCircleQuestion, Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { pageOf } from "@/shared/lib/page-of";
import { Button } from "@/shared/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { EmptyState } from "@/shared/ui/empty-state";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { QuestionDialog } from "./dialog/question-dialog";
import { helpQuestionsQuery } from "./help-questions-api";
import { QuestionRow } from "./question-row";
import { useMoveQuestion } from "./use-move-question";

/** What clients read in their Help Center, in the order they read it. */
export function HelpQuestionsSection() {
  const { t } = useTranslation();
  const questions = useQuery(helpQuestionsQuery);
  const [editing, setEditing] = useState<HelpQuestion | "new" | null>(null);
  const [wanted, setPage] = useState(1);
  const items = questions.data?.items ?? [];
  const { rows, page } = pageOf(items, wanted);
  const first = (page - 1) * PAGE_SIZE;
  const { move, isMoving } = useMoveQuestion(items, (index) =>
    setPage(Math.floor(index / PAGE_SIZE) + 1),
  );
  const isFull = items.length >= MAX_HELP_QUESTIONS;

  return (
    <Card aria-labelledby="settings-help-center">
      <CardHeader>
        <div>
          <CardTitle id="settings-help-center">{t("helpCenter.write.title")}</CardTitle>
          <CardDescription>{t("helpCenter.write.description")}</CardDescription>
        </div>
        <Button disabled={!questions.data || isFull} onClick={() => setEditing("new")}>
          <Plus aria-hidden />
          {t("helpCenter.write.add")}
        </Button>
      </CardHeader>
      {questions.isPending && <LoadingRows />}
      {questions.isError && (
        <LoadFailure error={questions.error} onRetry={() => void questions.refetch()} />
      )}
      {questions.data && items.length === 0 && (
        <EmptyState
          icon={MessageCircleQuestion}
          title={t("helpCenter.write.emptyTitle")}
          body={t("helpCenter.write.emptyBody")}
        />
      )}
      {items.length > 0 && (
        <ol start={first + 1} className="divide-y divide-line" aria-busy={isMoving}>
          {rows.map((question, row) => (
            <QuestionRow
              key={question.id}
              question={question}
              position={{ index: first + row, count: items.length }}
              moving={isMoving}
              onMove={(step) => move(first + row, step)}
              onEdit={() => setEditing(question)}
            />
          ))}
        </ol>
      )}
      <ListPager
        page={page}
        pageSize={PAGE_SIZE}
        total={items.length}
        onPage={setPage}
        label={t("helpCenter.pager")}
      />
      {isFull && (
        <p className="border-t border-line px-4 py-3.5 text-[13px] text-ink-muted tablet:px-6">
          {t("helpCenter.write.full", { count: MAX_HELP_QUESTIONS })}
        </p>
      )}
      {editing && (
        <QuestionDialog
          question={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            // A new question joins the end, so that is the page to be on.
            if (editing === "new") setPage(Infinity);
            setEditing(null);
          }}
        />
      )}
    </Card>
  );
}
