import type { Department } from "@cpsdesk/contracts";
import { Archive, ArchiveRestore, Pencil } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { departmentsApi } from "./departments-api";
import { RenameDepartmentDialog } from "./rename-department-dialog";
import { useDepartmentChange } from "./use-department-change";

export function DepartmentRow({ department }: { department: Department }) {
  const { t } = useTranslation();
  const [renaming, setRenaming] = useState(false);
  const name = { name: department.name };
  const archive = useDepartmentChange(
    (archived: boolean) => departmentsApi.setArchived(department.id, archived),
    (next) =>
      next.archived
        ? toast.warning(t("settings.departments.archived", { name: isolate(next.name) }))
        : toast.success(t("settings.departments.restored", { name: isolate(next.name) })),
  );
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 tablet:px-6">
      <div className="grid min-w-0 flex-1 gap-0.5">
        <span className="flex flex-wrap items-center gap-2 text-[15px] font-bold">
          <bdi className="truncate">{department.name}</bdi>
          {department.archived && (
            <Badge variant="warn">{t("settings.departments.archivedBadge")}</Badge>
          )}
        </span>
        <span className="text-[13px] text-ink-muted">
          {t("settings.departments.people", { count: department.people })}
        </span>
        {archive.isError && (
          <span role="alert" className="text-[13px] text-danger">
            {errorMessage(archive.error, t)}
          </span>
        )}
      </div>
      <div className="flex gap-1.5">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setRenaming(true)}
          aria-label={t("settings.departments.rename", name)}
          title={t("settings.departments.rename", name)}
        >
          <Pencil aria-hidden />
        </Button>
        <Button
          variant="secondary"
          size="sm"
          className="h-10"
          disabled={archive.isPending}
          onClick={() => archive.mutate(!department.archived)}
          aria-label={t(
            department.archived
              ? "settings.departments.restoreNamed"
              : "settings.departments.archiveNamed",
            name,
          )}
        >
          {department.archived ? <ArchiveRestore aria-hidden /> : <Archive aria-hidden />}
          {t(department.archived ? "settings.departments.restore" : "settings.departments.archive")}
        </Button>
      </div>
      {renaming && (
        <RenameDepartmentDialog department={department} onClose={() => setRenaming(false)} />
      )}
    </li>
  );
}
