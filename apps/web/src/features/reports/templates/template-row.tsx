import type { ReportTemplate } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { EllipsisVertical, LayoutTemplate, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { DeleteTemplateDialog } from "./delete-template-dialog";

/** A template's name, size and maker; the row opens its form. */
export function TemplateRow({ template }: { template: ReportTemplate }) {
  const { t } = useTranslation();
  return (
    <li className="relative flex items-center gap-3 px-4 py-3.5 tablet:px-6">
      <span
        aria-hidden
        className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand"
      >
        <LayoutTemplate className="size-4" />
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <Link
          to="/activity-reports/templates/$id/edit"
          params={{ id: template.id }}
          className="font-bold after:absolute after:inset-0"
        >
          <bdi>{template.name}</bdi>
        </Link>
        <span className="text-xs text-ink-muted">
          {t("reports.templates.count", { count: template.activities.length })}
          {" · "}
          <Trans
            i18nKey="reports.templates.by"
            values={{ name: template.createdBy ?? t("reports.formerMember") }}
            components={{ b: <bdi /> }}
          />
        </span>
      </span>
      <span className="relative">
        <TemplateMenu template={template} />
      </span>
    </li>
  );
}

function TemplateMenu({ template }: { template: ReportTemplate }) {
  const { t } = useTranslation();
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("reports.actionsFor", { name: template.name })}
          >
            <EllipsisVertical aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuItem asChild>
            <Link to="/activity-reports/templates/$id/edit" params={{ id: template.id }}>
              <Pencil aria-hidden />
              {t("reports.edit")}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem variant="danger" onSelect={() => setDeleting(true)}>
            <Trash2 aria-hidden />
            {t("reports.templates.delete.action")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteTemplateDialog template={template} open={deleting} onOpenChange={setDeleting} />
    </>
  );
}
