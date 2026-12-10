import type { ReportTemplate } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { EllipsisVertical, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { DeleteTemplateDialog } from "./delete-template-dialog";

export function TemplateMenu({ template }: { template: ReportTemplate }) {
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
