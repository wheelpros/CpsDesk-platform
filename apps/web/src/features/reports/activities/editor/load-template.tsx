import { useQuery } from "@tanstack/react-query";
import { LayoutTemplate } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { reportTemplatesQuery } from "../../reports-queries";
import type { Planned } from "../activity-values";

/** Adds a saved list of activities after those already written. */
export function LoadTemplate({ onLoad }: { onLoad: (activities: readonly Planned[]) => void }) {
  const { t } = useTranslation();
  const templates = useQuery(reportTemplatesQuery);
  const items = templates.data?.items ?? [];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="secondary" disabled={!templates.data}>
          <LayoutTemplate aria-hidden />
          {t("reports.activity.loadTemplate")}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-80 min-w-56 overflow-y-auto">
        {items.length === 0 && (
          <DropdownMenuItem disabled>{t("reports.activity.noTemplates")}</DropdownMenuItem>
        )}
        {items.map((template) => (
          <DropdownMenuItem key={template.id} onSelect={() => onLoad(template.activities)}>
            <span className="grid min-w-0">
              <bdi className="truncate font-bold">{template.name}</bdi>
              <span className="text-xs text-ink-muted">
                {t("reports.templates.count", { count: template.activities.length })}
              </span>
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
