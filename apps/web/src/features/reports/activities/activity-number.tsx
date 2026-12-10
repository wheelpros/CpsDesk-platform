import { Check } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export interface ActivityNumberProps {
  number: number;
  done?: boolean;
  failed?: boolean;
}

export function ActivityNumber({ number, done, failed }: ActivityNumberProps) {
  return (
    <span
      className={cn(
        "grid size-7 shrink-0 place-items-center rounded-full bg-field text-[13px] font-extrabold tabular-nums",
        done && "bg-success-soft text-success",
        failed && "bg-danger-soft text-danger",
      )}
    >
      {done && !failed ? (
        <>
          <Check aria-hidden className="size-4" />
          <span className="sr-only">{number}</span>
        </>
      ) : (
        number
      )}
    </span>
  );
}
