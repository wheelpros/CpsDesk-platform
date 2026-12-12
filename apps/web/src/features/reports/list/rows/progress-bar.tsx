import { useTranslation } from "react-i18next";

/** How many activities are done, as a bar with its figures. */
export function ProgressBar({ done, total }: { done: number; total: number }) {
  const { t } = useTranslation();
  return (
    <span className="flex items-center gap-2 text-[13px] whitespace-nowrap tabular-nums">
      <span aria-hidden className="h-1.5 w-14 overflow-hidden rounded-full bg-field">
        <span
          className="block h-full rounded-full bg-brand"
          style={{ width: `${total ? (done / total) * 100 : 0}%` }}
        />
      </span>
      {t("reports.progress", { done, total })}
    </span>
  );
}
