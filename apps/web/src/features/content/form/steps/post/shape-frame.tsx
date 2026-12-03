import type { ContentShape } from "@cpsdesk/contracts";
import { cn } from "@/shared/lib/cn";

const FRAME: Record<ContentShape, string> = {
  square: "h-5 aspect-square",
  portrait: "h-5 aspect-[4/5]",
  story: "h-5 aspect-[9/16]",
  landscape: "w-7 aspect-video",
};

/** The shape drawn at its real proportions, so the choice reads at a glance. */
export function ShapeFrame({ shape }: { shape: ContentShape }) {
  return (
    <span aria-hidden className="grid h-5 place-items-center">
      <span className={cn("rounded-[3px] border-[1.5px] border-current", FRAME[shape])} />
    </span>
  );
}
