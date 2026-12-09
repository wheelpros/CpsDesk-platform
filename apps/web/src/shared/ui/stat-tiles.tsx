import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export interface StatTile {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
}

/** The row of figures above a list or a project, two to a row on a phone. */
export function StatTiles({ tiles, label }: { tiles: readonly StatTile[]; label: string }) {
  return (
    <ul
      aria-label={label}
      className={cn(
        "mb-5.5 grid grid-cols-2 gap-3",
        tiles.length === 3 ? "tablet:grid-cols-3" : "tablet:grid-cols-4",
      )}
    >
      {tiles.map((tile) => (
        <li
          key={tile.label}
          className="flex items-center gap-3 rounded-panel bg-surface p-4 shadow-card dark:border dark:border-line dark:shadow-none"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-ink">
            <tile.icon className="size-5" aria-hidden />
          </span>
          <span className="grid min-w-0">
            <span className="text-xl font-extrabold tabular-nums">{tile.value}</span>
            <span className="truncate text-xs text-ink-muted">{tile.label}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
