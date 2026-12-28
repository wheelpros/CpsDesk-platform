import type { OwnPart, OwnPartPlan } from "./own-part";

type OwnEvent = "inputs" | "status" | "estimate" | "note";
interface PlannedEvent<Kind extends string> {
  action: `${Kind}.own_${OwnEvent}_changed`;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
}

/**
 * The audit records of a teammate's save. A first estimate given with the move
 * that asked for it belongs to that move; any other change of it is its own.
 */
export function ownPartEvents<Kind extends "content" | "phase">(
  kind: Kind,
  part: Pick<OwnPart<string>, "estimateMinutes">,
  { texts, work }: OwnPartPlan<string>,
): PlannedEvent<Kind>[] {
  const inputs = Object.keys(texts);
  const { status, estimateMinutes, workNote } = work;
  const isOwnEstimate = estimateMinutes !== undefined && (!status || part.estimateMinutes !== null);
  return [
    ...(inputs.length
      ? [{ action: `${kind}.own_inputs_changed` as const, after: { inputs } }]
      : []),
    ...(status ? [{ action: `${kind}.own_status_changed` as const, after: { status } }] : []),
    ...(isOwnEstimate
      ? [
          {
            action: `${kind}.own_estimate_changed` as const,
            before: { estimateMinutes: part.estimateMinutes },
            after: { estimateMinutes },
          },
        ]
      : []),
    ...(workNote !== undefined ? [{ action: `${kind}.own_note_changed` as const }] : []),
  ];
}
