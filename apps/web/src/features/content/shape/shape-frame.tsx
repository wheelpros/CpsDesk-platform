import type { ContentShape } from "@cpsdesk/contracts";
import { cn } from "@/shared/lib/cn";
import { SHAPE_ASPECT } from "./shape-classes";

/** The shape drawn at its real proportions, so the choice reads at a glance. */
export function ShapeFrame({ shape }: { shape: ContentShape }) {
  return (
    <span aria-hidden className="grid h-5 place-items-center">
      <span
        className={cn(
          "rounded-[3px] border-[1.5px] border-current",
          shape === "landscape" ? "w-7" : "h-5",
          SHAPE_ASPECT[shape],
        )}
      />
    </span>
  );
}
