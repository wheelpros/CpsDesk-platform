import { useTranslation } from "react-i18next";
import type { ListedForm } from "./form-collection";

interface FormRowProps {
  form: ListedForm;
  onOpen: () => void;
}

export function FormRow({ form, onOpen }: FormRowProps) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-h-17 w-full items-center gap-3 px-3.5 py-3 text-start hover:bg-nav-hover tablet:gap-5 tablet:px-4.5"
    >
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="truncate text-[15px] font-bold" title={form.title}>
          <bdi>{form.title}</bdi>
        </span>
        <span className="truncate text-[13px] text-ink-muted">{form.rowNote}</span>
      </span>
      <span className="hidden shrink-0 text-[13px] text-ink-muted wide:inline">
        {t("forms.questionCount", { count: form.questionCount })}
      </span>
      <span className="shrink-0 text-[13px] text-ink-muted">{form.time}</span>
      {form.pill}
    </button>
  );
}
