import { ringShares, type RingPart } from "./ring-geometry";

interface RingLegendProps<S extends string> {
  parts: readonly RingPart<S>[];
  status: S | null;
  onPoint: (status: S | null) => void;
  onPick: (status: S) => void;
}

/** Each status with its count and share, as a button that filters by it. */
export function RingLegend<S extends string>(props: RingLegendProps<S>) {
  const { parts, status, onPoint, onPick } = props;
  const shares = ringShares(parts);
  return (
    <ul className="mt-1 tablet:mt-2">
      {parts.map((part, i) => (
        <li key={part.status}>
          <button
            type="button"
            aria-pressed={status === part.status}
            disabled={!part.count && status !== part.status}
            onClick={() => onPick(part.status)}
            onPointerEnter={() => onPoint(part.status)}
            onPointerLeave={() => onPoint(null)}
            className="-mx-2 grid min-h-11 w-[calc(100%+1rem)] grid-cols-[0.75rem_minmax(0,1fr)_auto] items-center gap-2 rounded-control px-2 text-start text-sm not-disabled:hover:bg-nav-hover disabled:text-ink/80 aria-pressed:bg-brand-soft tablet:grid-cols-[0.75rem_minmax(0,1fr)_auto_2.875rem] tablet:gap-3 tablet:px-3"
          >
            <span className="size-3 rounded-sm" style={{ background: part.colour }} aria-hidden />
            <span>{part.label}</span>
            <span className="text-[17px] font-bold tabular-nums">{part.count}</span>
            <span className="hidden text-end text-[13px] text-ink/80 tabular-nums tablet:inline">
              <span dir="ltr">{shares[i]}%</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
