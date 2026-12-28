import { CircleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatList } from "@/shared/lib/lists";
import type { Task } from "./task-details";

/** On a phase or a post: what was asked for and isn't there yet. */
export function MissingInputs({ item }: { item: Task }) {
  const { t, i18n } = useTranslation();
  const names =
    item.type === "phase"
      ? item.missing.map((input) => t(`workInputs.phase.${input}`))
      : item.type === "content"
        ? item.missing.map((input) => t(`workInputs.post.${input}`))
        : [];
  if (names.length === 0) return null;
  return (
    <span className="flex items-start gap-1.5 text-xs whitespace-normal text-ink-muted">
      <CircleAlert aria-hidden className="mt-px size-3.5 shrink-0 text-warn" />
      {t("workInputs.notAddedList", { inputs: formatList(names, i18n.language) })}
    </span>
  );
}
