import type { MyForm } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";
import { isolate } from "@/shared/lib/bidi";
import { cn } from "@/shared/lib/cn";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Button } from "@/shared/ui/button";
import { PAPER } from "@/features/forms/builder/paper";
import { myFormsPageQuery } from "@/features/forms/forms-queries";
import { QuestionSheet } from "@/features/forms/reader/question-sheet";

interface SentScreenProps {
  form: MyForm;
  /** Sent a moment ago, rather than opened to read. */
  justSent: boolean;
}

/** The stamped form with its answers, and the next one waiting. */
export function SentScreen({ form, justSent }: SentScreenProps) {
  const { t } = useTranslation();
  const agency = useAgencyName();
  const formatDate = useFormatDate();
  const { response } = form;
  const byline = response
    ? t("forms.sent.by", {
        name: isolate(response.submittedBy),
        date: formatDate(response.submittedAt),
      })
    : "";
  return (
    <div className="mx-auto grid w-full max-w-170 content-start gap-4 pb-6">
      <span
        aria-hidden
        className={cn(
          "grid size-16 -rotate-8 place-items-center rounded-full bg-success text-on-solid tablet:size-19",
          justSent && "stamp-in",
        )}
      >
        <Check className="size-8" />
      </span>
      <div className="grid gap-1" role={justSent ? "status" : undefined}>
        <h2 className="text-[27px] font-bold [overflow-wrap:anywhere] tablet:text-[34px]">
          {justSent ? t("forms.sent.title") : <bdi>{form.title}</bdi>}
        </h2>
        <p className="text-ink/80">
          {justSent ? t("forms.sent.body", { agency: isolate(agency) }) : byline}
        </p>
      </div>
      <div className={cn(PAPER, "tablet:p-7")}>
        <QuestionSheet sections={form.sections} answers={response?.answers ?? []} />
      </div>
      <div className="grid gap-2.5 tablet:flex">
        {justSent && <NextForm />}
        <Button variant="secondary" className="h-13.5 rounded-2xl" asChild>
          <Link to="/forms">{t("forms.answer.backToForms")}</Link>
        </Button>
      </div>
    </div>
  );
}

function NextForm() {
  const { t } = useTranslation();
  const waiting = useQuery(myFormsPageQuery({ page: 1, status: "waiting" }));
  const next = waiting.isFetching ? undefined : waiting.data?.items[0];
  if (!next) return null;
  return (
    <Button className="h-13.5 rounded-2xl px-8 text-base" asChild>
      <Link to="/forms/$id/answer" params={{ id: next.id }}>
        {t("forms.sent.next")}
      </Link>
    </Button>
  );
}
