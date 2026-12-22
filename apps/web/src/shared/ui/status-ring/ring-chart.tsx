import { cn } from "@/shared/lib/cn";
import { ringArcs, ringTotal, type RingPart } from "./ring-geometry";

const RADIUS = 78;
const AROUND = 2 * Math.PI * RADIUS;
const WIDTH = 22;
const WIDTH_SHOWN = 28;
const GAP = 5;

interface RingChartProps<S extends string> {
  parts: readonly RingPart<S>[];
  /** What the total counts, such as "tasks". */
  unit: string;
  shown: S | null;
  onPoint: (status: S | null) => void;
  onPick: (status: S) => void;
}

/** The same numbers as the legend, which is what keyboards and screen readers use. */
export function RingChart<S extends string>(props: RingChartProps<S>) {
  const { parts, unit, shown, onPoint, onPick } = props;
  const inRing = parts.find((part) => part.status === shown);
  const total = ringTotal(parts);
  return (
    <div className="relative grid place-items-center" aria-hidden>
      <svg viewBox="0 0 200 200" className="w-full overflow-visible">
        {total === 0 && (
          <circle
            cx="100"
            cy="100"
            r={RADIUS}
            fill="none"
            strokeWidth={WIDTH}
            className="stroke-line dark:stroke-field-line"
          />
        )}
        {ringArcs(parts, AROUND, GAP).map((arc) => (
          <circle
            key={arc.status}
            cx="100"
            cy="100"
            r={RADIUS}
            fill="none"
            stroke={arc.colour}
            strokeWidth={inRing?.status === arc.status ? WIDTH_SHOWN : WIDTH}
            strokeDasharray={`${arc.length} ${AROUND}`}
            strokeDashoffset={-arc.offset}
            transform="rotate(-90 100 100)"
            className={cn(
              "cursor-pointer transition-[opacity,stroke-width]",
              inRing && inRing.status !== arc.status && "opacity-30",
            )}
            onPointerEnter={() => onPoint(arc.status)}
            onPointerLeave={() => onPoint(null)}
            onClick={() => onPick(arc.status)}
          />
        ))}
      </svg>
      <span className="pointer-events-none absolute grid max-w-17.5 justify-items-center text-center tablet:max-w-29">
        <span className="text-[25px] leading-none font-bold tabular-nums tablet:text-[44px]">
          {inRing ? inRing.count : total}
        </span>
        <span className="mt-0.5 text-xs text-ink/80 tablet:mt-1.5 tablet:text-[13px]">
          {inRing ? inRing.label : unit}
        </span>
      </span>
    </div>
  );
}
