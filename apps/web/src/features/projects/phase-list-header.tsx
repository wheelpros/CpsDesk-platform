import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Button } from "@/shared/ui/button";
import { CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";

interface PhaseListHeaderProps {
  id: string;
  title: string;
  hint: string;
  day: string | null;
  onShowAll: () => void;
}

/** The phase list's title, and the day it's narrowed to with a way back to all. */
export function PhaseListHeader({ id, title, hint, day, onShowAll }: PhaseListHeaderProps) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <CardHeader>
      <div>
        <CardTitle id={id}>{title}</CardTitle>
        <CardDescription>
          {day ? t("projects.phases.onDay", { date: formatDate(day) }) : hint}
        </CardDescription>
      </div>
      {day && (
        <Button variant="secondary" size="sm" onClick={onShowAll}>
          {t("projects.phases.showAll")}
        </Button>
      )}
    </CardHeader>
  );
}
