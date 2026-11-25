import { LayoutGrid, List } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";

export type FileView = "grid" | "list";

const STORAGE_KEY = "cpsdesk.files-view";

/** Grid or list, remembered in this browser. */
export function useFileView(): [FileView, (view: FileView) => void] {
  const [view, setView] = useState<FileView>(() =>
    localStorage.getItem(STORAGE_KEY) === "list" ? "list" : "grid",
  );
  return [
    view,
    (next) => {
      localStorage.setItem(STORAGE_KEY, next);
      setView(next);
    },
  ];
}

const VIEWS = [
  { view: "grid", icon: LayoutGrid },
  { view: "list", icon: List },
] as const;

interface ViewSwitchProps {
  value: FileView;
  onChange: (view: FileView) => void;
}

export function ViewSwitch({ value, onChange }: ViewSwitchProps) {
  const { t } = useTranslation();
  return (
    <div
      role="group"
      aria-label={t("files.view.label")}
      className="inline-flex shrink-0 gap-1 rounded-control bg-tab-track p-1"
    >
      {VIEWS.map(({ view, icon: Icon }) => (
        <button
          key={view}
          type="button"
          aria-pressed={value === view}
          aria-label={t(`files.view.${view}`)}
          onClick={() => onChange(view)}
          className={cn(
            "grid size-8.5 place-items-center rounded-lg text-tab-ink hover:text-ink",
            value === view && "bg-surface text-ink shadow-tab",
          )}
        >
          <Icon className="size-4" aria-hidden />
        </button>
      ))}
    </div>
  );
}
