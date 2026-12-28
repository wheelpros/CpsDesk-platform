import {
  missingInputs,
  needsEstimate,
  type AssignmentStatus,
  type EstimatedPart,
  type InputLock,
  type InputState,
  type Rewritten,
} from "@cpsdesk/contracts";

/*
 * What someone may save about their own part of a post or a phase: the inputs
 * they were given, their progress, estimate and note. One rule for both, with
 * nothing written here; the owning repository applies the plan under its lock.
 */

export interface OwnPart<Input extends string> extends EstimatedPart {
  status: AssignmentStatus;
  workNote: string | null;
  inputs: readonly Input[];
}

type Texts<Text extends string> = Record<Text, string | null>;

/** The post or phase as it stands once locked. */
export interface OwnPartItem<Text extends Input, Input extends string> {
  lock: InputLock | null;
  texts: Texts<Text>;
  /** Which inputs hold something, once these are its texts. */
  state: (texts: Texts<Text>) => InputState<Input>;
}

interface OwnWork {
  status?: AssignmentStatus;
  estimateMinutes?: number;
  workNote?: string | null;
}

export interface OwnPartChange<Text extends string> extends OwnWork {
  texts?: Partial<Record<Text, Rewritten<string | null>>>;
}

/** What to write; whatever didn't change is left out. */
export interface OwnPartPlan<Text extends string> {
  texts: Partial<Texts<Text>>;
  work: OwnWork;
}

export type OwnPartRefusal<Input extends string = string> =
  | { refusal: "inputs_missing"; missing: Input[] }
  | {
      refusal:
        | "not_assigned"
        | "not_given"
        | "locked"
        | "stale"
        | "status_closed"
        | "estimate_missing"
        | "estimate_closed";
    };

export function planOwnPart<Text extends Input, Input extends string>(
  part: OwnPart<Input>,
  item: OwnPartItem<Text, Input>,
  change: OwnPartChange<Text>,
): OwnPartPlan<Text> | OwnPartRefusal<Input> {
  const texts = planTexts(part, item, change.texts ?? {});
  if ("refusal" in texts) return texts;
  const work = planWork(part, change);
  if ("refusal" in work) return work;
  if (change.status === "done" && !item.lock) {
    const missing = missingInputs(part.inputs, item.state({ ...item.texts, ...texts.changed }));
    if (missing.length) return { refusal: "inputs_missing", missing };
  }
  return { texts: texts.changed, work };
}

function planTexts<Text extends Input, Input extends string>(
  part: Pick<OwnPart<Input>, "inputs">,
  item: Pick<OwnPartItem<Text, Input>, "lock" | "texts">,
  wanted: NonNullable<OwnPartChange<Text>["texts"]>,
): { changed: Partial<Texts<Text>> } | OwnPartRefusal<Input> {
  const changed: Partial<Texts<Text>> = {};
  for (const input of Object.keys(wanted) as Text[]) {
    const text = wanted[input];
    if (!text) continue;
    if (!part.inputs.includes(input)) return { refusal: "not_given" };
    const now = item.texts[input];
    if (now === text.to) continue;
    if (item.lock) return { refusal: "locked" };
    if (now !== text.from) return { refusal: "stale" };
    changed[input] = text.to;
  }
  return { changed };
}

function planWork(
  part: OwnPart<string>,
  { status, estimateMinutes, workNote }: OwnWork,
): OwnWork | OwnPartRefusal<never> {
  const next = status ?? part.status;
  if (status && needsEstimate(part, next) && !estimateMinutes) {
    return { refusal: "estimate_missing" };
  }
  const isNewEstimate = estimateMinutes !== undefined && estimateMinutes !== part.estimateMinutes;
  if (isNewEstimate && !takesEstimate(part, next)) return { refusal: "estimate_closed" };
  return {
    ...(next !== part.status && { status: next }),
    ...(isNewEstimate && { estimateMinutes }),
    ...(workNote !== undefined && workNote !== part.workNote && { workNote }),
  };
}

/** An estimate is for work under way; finishing settles it, unless one is still owed. */
const takesEstimate = (part: OwnPart<string>, next: AssignmentStatus) =>
  next === "in_progress" ||
  (next === "done" && (part.status !== "done" || needsEstimate(part, next)));
