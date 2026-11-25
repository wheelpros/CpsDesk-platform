import { LayoutGrid, List } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";

export type CollectionView = "grid" | "list";

/** Grid or list, remembered in this browser. */
export function useCollectionView(
  storageKey: string,
): [CollectionView, (view: CollectionView) => void] {
  const [view, setView] = useState<CollectionView>(() =>
    localStorage.getItem(storageKey) === "list" ? "list" : "grid",
  );
  return [
    view,
    (next) => {
      localStorage.setItem(storageKey, next);
      setView(next);
    },
  ];
}

const VIEWS = [
  { view: "grid", icon: LayoutGrid },
  { view: "list", icon: List },
] as const;

interface ViewSwitchProps {
  value: CollectionView;
  onChange: (view: CollectionView) => void;
}

export function ViewSwitch({ value, onChange }: ViewSwitchProps) {
  const { t } = useTranslation();
  return (
    <div
      role="group"
      aria-label={t("shared.view.label")}
      className="inline-flex shrink-0 gap-1 rounded-control bg-tab-track p-1"
    >
      {VIEWS.map(({ view, icon: Icon }) => (
        <button
          key={view}
          type="button"
          aria-pressed={value === view}
          aria-label={t(`shared.view.${view}`)}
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
