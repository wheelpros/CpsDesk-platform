import { Check, Flag } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { cn } from "@/shared/lib/cn";
import {
  hasQuarters,
  missingIn,
  answeredCount,
  QUARTERS,
  reachOf,
  stopsOf,
  type Stop,
} from "./progress";
import type { AnswerFlow } from "../use-answer-flow";
import type { SaveState } from "@/shared/hooks/use-save-as-typed";

interface JourneyPathProps {
  flow: AnswerFlow;
  saved: SaveState;
}

/** Progress as a path of numbered stops with a flag at the end, and what is left in words. */
export function JourneyPath({ flow, saved }: JourneyPathProps) {
  const { t } = useTranslation();
  const stops = stopsOf(flow.form, flow.answers);
  const reach = reachOf(stops);
  const answered = answeredCount(flow.form, flow.answers);
  return (
    <div className="grid gap-2">
      <progress
        className="sr-only"
        max={flow.questions.length}
        value={answered}
        aria-label={t("forms.progress.label")}
      />
      <div className="relative flex justify-between">
        <span
          aria-hidden
          className="absolute inset-x-3.5 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--tint)_18%,var(--surface))]"
        >
          <span
            className="block h-full rounded-full bg-(--tint) transition-[width] duration-300"
            style={{ width: `${reach}%` }}
          />
        </span>
        {hasQuarters(stops) ? (
          <>
            <Marker isDone={reach > 0} />
            {QUARTERS.slice(0, -1).map((quarter) => (
              <Marker key={quarter} isDone={reach >= quarter} />
            ))}
          </>
        ) : (
          stops.map((stop, i) => <StopButton key={i} stop={stop} index={i} flow={flow} />)
        )}
        <span className="relative grid h-11 place-items-center" aria-hidden>
          <span
            className={cn(
              "grid size-7.5 place-items-center rounded-full border-2 border-[color-mix(in_srgb,var(--tint)_30%,var(--surface))] bg-surface text-(--tint)",
              reach === 100 && "border-success bg-success text-on-solid",
            )}
          >
            <Flag className="size-4 rtl:-scale-x-100" />
          </span>
        </span>
      </div>
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm">
        <Where flow={flow} stops={stops} />
        <span className="flex flex-wrap items-baseline gap-x-3 text-[13px] text-ink/80">
          <Left flow={flow} answered={answered} />
          <Saved state={saved} />
        </span>
      </p>
    </div>
  );
}

function Marker({ isDone }: { isDone: boolean }) {
  return (
    <span className="relative grid h-11 w-7.5 place-items-center" aria-hidden>
      <span
        className={cn(
          "size-4 rounded-full border-2 border-[color-mix(in_srgb,var(--tint)_30%,var(--surface))] bg-surface",
          isDone && "border-(--tint) bg-(--tint)",
        )}
      />
    </span>
  );
}

interface StopButtonProps {
  stop: Stop;
  index: number;
  flow: AnswerFlow;
}

function StopButton({ stop, index, flow }: StopButtonProps) {
  const { t } = useTranslation();
  const isHere = flow.step === index;
  const state = flow.sectioned
    ? t("forms.progress.answered", { done: stop.answered, total: stop.total })
    : stop.done && t("forms.fact.answered");
  return (
    <button
      type="button"
      aria-current={isHere ? "step" : undefined}
      title={stop.name}
      aria-label={[`${index + 1}. ${isolate(stop.name)}`, state].filter(Boolean).join(" · ")}
      onClick={() => flow.goTo(index)}
      className="relative grid h-11 min-w-7.5 place-items-center rounded-full"
    >
      <span
        className={cn(
          "grid size-7.5 place-items-center rounded-full border-2 border-[color-mix(in_srgb,var(--tint)_30%,var(--surface))] bg-surface text-[13px] font-bold text-ink tabular-nums",
          stop.done && "border-(--tint) bg-(--tint) text-brand-ink",
          isHere && "ring-3 ring-[color-mix(in_srgb,var(--tint)_35%,transparent)]",
        )}
      >
        {stop.done ? <Check className="size-4" aria-hidden /> : index + 1}
      </span>
    </button>
  );
}

function Where({ flow, stops }: { flow: AnswerFlow; stops: readonly Stop[] }) {
  const { t } = useTranslation();
  const place = { number: flow.step + 1, total: flow.count };
  return (
    <strong>
      {flow.sectioned
        ? t("forms.progress.section", {
            ...place,
            name: isolate(stops[flow.step]?.name ?? ""),
          })
        : t("forms.progress.question", place)}
    </strong>
  );
}

function Left({ flow, answered }: { flow: AnswerFlow; answered: number }) {
  const { t } = useTranslation();
  const missing = missingIn(flow.form, flow.answers).length;
  if (missing) return <span>{t("forms.progress.requiredLeft", { count: missing })}</span>;
  const isComplete = answered === flow.questions.length;
  return (
    <span>{t(isComplete ? "forms.progress.allAnswered" : "forms.progress.optionalLeft")}</span>
  );
}

function Saved({ state }: { state: SaveState }) {
  const { t } = useTranslation();
  if (state === "idle") return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1",
        state === "failed" && "font-bold text-danger",
      )}
    >
      {state === "saved" && <Check className="size-3.5" aria-hidden />}
      {t(`forms.save.${state}`)}
    </span>
  );
}
