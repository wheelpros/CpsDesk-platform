import { CATEGORIES_FOR, type NotificationCategory } from "@cpsdesk/contracts";
import { CheckCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { FilterSelect } from "@/shared/ui/filter-select";

interface NoticesToolbarProps {
  side: "staff" | "client";
  category: NotificationCategory | null;
  onCategory: (category: NotificationCategory | null) => void;
  unread: number;
  onReadAll: () => void;
  readingAll: boolean;
}

/** The category filter and Mark all as read, which keeps to the chosen category. */
export function NoticesToolbar({
  side,
  category,
  onCategory,
  unread,
  onReadAll,
  readingAll,
}: NoticesToolbarProps) {
  const { t } = useTranslation();
  const options = CATEGORIES_FOR[side].map((value) => ({
    value,
    label: t(`notifications.categories.${value}`),
  }));
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 tablet:px-6">
      <FilterSelect
        label={t("notifications.filter.label")}
        allLabel={t("notifications.filter.all")}
        options={options}
        value={category}
        onChange={onCategory}
      />
      <Button variant="ghost" size="sm" disabled={unread === 0 || readingAll} onClick={onReadAll}>
        <CheckCheck aria-hidden />
        {t("notifications.actions.readAll")}
      </Button>
    </div>
  );
}
