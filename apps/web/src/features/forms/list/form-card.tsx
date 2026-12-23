import { FORM_CARD_QUESTIONS } from "@cpsdesk/contracts";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { QUESTION_ICON } from "../common/question-types";
import type { ListedForm } from "./form-collection";

interface FormCardProps {
  form: ListedForm;
  onOpen: () => void;
}

/** A form as a sheet of paper on its client's colour, listing its first questions. */
export function FormCard({ form, onOpen }: FormCardProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      style={form.tint}
      className="group grid h-full w-full content-start gap-2.5 rounded-card pb-1.5 text-start"
    >
      <span className="block h-32 overflow-hidden rounded-card bg-[color-mix(in_srgb,var(--tint)_17%,var(--canvas))] tablet:h-37.5">
        <Sheet form={form} />
      </span>
      <span className="grid min-w-0 gap-1 px-1">
        <span className="truncate text-[15px] font-bold" title={form.title}>
          <bdi>{form.title}</bdi>
        </span>
        <span className="truncate text-[13px] text-ink-muted">{form.cardNote}</span>
        <span className={cn("mt-1", form.menu && "pe-10")}>{form.pill}</span>
      </span>
    </button>
  );
}

function Sheet({ form }: { form: ListedForm }) {
  const { t } = useTranslation();
  const more = form.questionCount - FORM_CARD_QUESTIONS;
  return (
    <span className="mx-auto mt-4 grid h-full w-[90%] content-start gap-2 rounded-[0.25rem_0.875rem_0_0] bg-surface p-3 text-[13px] shadow-card transition-transform group-hover:-translate-y-1.5 group-focus-visible:-translate-y-1.5 tablet:mt-4.5 tablet:w-[86%] tablet:p-3.5 rtl:rounded-[0.875rem_0.25rem_0_0]">
      {form.firstQuestions.slice(0, FORM_CARD_QUESTIONS).map((question, i) => {
        const Icon = form.answered ? Check : QUESTION_ICON[question.type];
        return (
          <span key={i} className="flex min-w-0 items-center gap-2">
            <Icon className="size-3.5 shrink-0 text-(--tint)" aria-hidden />
            <span className="truncate">
              <bdi>{question.prompt}</bdi>
            </span>
          </span>
        );
      })}
      {more > 0 && (
        <span className="text-xs text-ink-muted">{t("forms.more", { count: more })}</span>
      )}
    </span>
  );
}
