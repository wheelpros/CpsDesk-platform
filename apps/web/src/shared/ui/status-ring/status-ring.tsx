import { useState } from "react";
import { RingChart } from "./ring-chart";
import type { RingPart } from "./ring-geometry";
import { RingLegend } from "./ring-legend";

interface StatusRingProps<S extends string> {
  title: string;
  parts: readonly RingPart<S>[];
  /** What the total counts, such as "tasks". */
  unit: string;
  status: S | null;
  onStatus: (status: S | null) => void;
}

/**
 * How many records are in each status: a ring and its legend, for the first two
 * columns of a grid. Picking a status filters by it; picking it again clears that.
 */
export function StatusRing<S extends string>(props: StatusRingProps<S>) {
  const { title, parts, unit, status, onStatus } = props;
  const [pointed, setPointed] = useState<S | null>(null);
  const toggle = (next: S) => onStatus(status === next ? null : next);
  return (
    <>
      <RingChart
        parts={parts}
        unit={unit}
        shown={pointed ?? status}
        onPoint={setPointed}
        onPick={toggle}
      />
      <div className="min-w-0">
        <h2 className="text-base font-bold tablet:text-lg">{title}</h2>
        <RingLegend parts={parts} status={status} onPoint={setPointed} onPick={toggle} />
      </div>
    </>
  );
}
