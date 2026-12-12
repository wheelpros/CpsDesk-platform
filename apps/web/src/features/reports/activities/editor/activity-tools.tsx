import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";

interface ActivityToolsProps {
  index: number;
  total: number;
  onMove: (to: number) => void;
  onRemove: () => void;
}

/** Move an activity up or down, or remove it. A report keeps at least one. */
export function ActivityTools({ index, total, onMove, onRemove }: ActivityToolsProps) {
  const { t } = useTranslation();
  const named = { number: index + 1 };
  const tools = [
    { key: "moveUp", icon: ArrowUp, off: index === 0, run: () => onMove(index - 1) },
    { key: "moveDown", icon: ArrowDown, off: index === total - 1, run: () => onMove(index + 1) },
    { key: "remove", icon: Trash2, off: total === 1, run: onRemove },
  ];
  return (
    <div className="flex shrink-0 gap-1">
      {tools.map(({ key, icon: Icon, off, run }) => (
        <Button
          key={key}
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={off}
          aria-label={t(`reports.activity.${key}`, named)}
          title={t(`reports.activity.${key}`, named)}
          onClick={run}
        >
          <Icon aria-hidden className={key === "remove" ? "text-danger" : undefined} />
        </Button>
      ))}
    </div>
  );
}
