import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export interface StatTile {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  /** A change beside the figure, such as +4, with what it compares to for screen readers. */
  trend?: { change: number; label: string };
  /** "warn" when the figure asks for attention. */
  tone?: "warn";
  /** Makes the tile a shortcut to the list behind its figure. */
  onClick?: () => void;
}

const TILE =
  "flex items-center gap-3 rounded-panel bg-surface p-4 text-start shadow-card dark:border dark:border-line dark:shadow-none";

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
        <li key={tile.label} className="grid">
          {tile.onClick ? (
            <button
              type="button"
              onClick={tile.onClick}
              className={cn(
                TILE,
                "outline-none transition-colors hover:bg-nav-hover focus-visible:ring-3 focus-visible:ring-focus/30",
              )}
            >
              <TileBody tile={tile} />
            </button>
          ) : (
            <div className={TILE}>
              <TileBody tile={tile} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function TileBody({ tile }: { tile: StatTile }) {
  const isWarn = tile.tone === "warn";
  return (
    <>
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-xl",
          isWarn ? "bg-warn-soft text-warn" : "bg-brand-soft text-ink",
        )}
      >
        <tile.icon className="size-5" aria-hidden />
      </span>
      <span className="grid min-w-0">
        <span className="flex items-baseline gap-1.5">
          <span className={cn("text-xl font-extrabold tabular-nums", isWarn && "text-warn")}>
            {tile.value}
          </span>
          {tile.trend && <Trend {...tile.trend} />}
        </span>
        <span className="truncate text-xs text-ink-muted">{tile.label}</span>
      </span>
    </>
  );
}

/** +4 in green, −2 in red; nothing when the figure has not moved. */
function Trend({ change, label }: { change: number; label: string }) {
  if (change === 0) return null;
  return (
    <span
      className={cn("text-xs font-bold tabular-nums", change > 0 ? "text-success" : "text-danger")}
    >
      <span dir="ltr">{`${change > 0 ? "+" : "−"}${Math.abs(change)}`}</span>
      <span className="sr-only"> {label}</span>
    </span>
  );
}
