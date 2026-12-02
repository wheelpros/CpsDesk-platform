import { cn } from "@/shared/lib/cn";
import { useBuilderContext } from "../builder-context";

interface QuestionNumberProps {
  questionKey: string;
  number: number;
}

/** Green once the question is complete, red once it was left unfinished. */
export function QuestionNumber({ questionKey, number }: QuestionNumberProps) {
  const { checks, outstanding } = useBuilderContext();
  const belongs = (check: { questionKey?: string }) => check.questionKey === questionKey;
  const isDone = !checks.some(belongs);
  const isMissing = outstanding.some(belongs);
  return (
    <span
      className={cn(
        "grid size-7 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--tint)_14%,var(--surface))] text-[13px] font-bold tabular-nums",
        isDone && "bg-success-soft text-success",
        isMissing && "bg-danger text-on-solid",
      )}
    >
      {number}
    </span>
  );
}
