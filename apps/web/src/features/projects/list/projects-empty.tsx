import { FolderKanban, SearchX } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";

interface ProjectsEmptyProps {
  filtered: boolean;
  onClear: () => void;
  /** New project, when the viewer may make one. */
  action?: ReactNode;
}

/** Nothing yet, or nothing matching: each says what to do next. */
export function ProjectsEmpty({ filtered, onClear, action }: ProjectsEmptyProps) {
  const { t } = useTranslation();
  const Icon = filtered ? SearchX : FolderKanban;
  return (
    <div className="grid justify-items-center gap-2 px-6 py-10 text-center">
      <Icon className="size-8 text-ink-faint" aria-hidden />
      <p className="font-bold">{t(filtered ? "projects.empty.noMatch" : "projects.empty.none")}</p>
      <p className="text-[13px] text-ink-muted">
        {t(filtered ? "projects.empty.noMatchHint" : "projects.empty.noneHint")}
      </p>
      <div className="mt-2">
        {filtered ? (
          <Button variant="secondary" onClick={onClear}>
            {t("projects.empty.clear")}
          </Button>
        ) : (
          action
        )}
      </div>
    </div>
  );
}
