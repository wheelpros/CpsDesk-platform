import type { ContentShape } from "@cpsdesk/contracts";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

/** Where there's room, the words sit beside a tall or square picture, and under a wide one. */
const COLUMNS: Record<ContentShape, string> = {
  square: "@min-[35rem]:grid-cols-2",
  portrait: "@min-[35rem]:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]",
  story: "@min-[35rem]:grid-cols-[16.25rem_minmax(0,1fr)]",
  landscape: "",
};

interface ShapeLayoutProps {
  shape: ContentShape;
  pictures: ReactNode;
  words: ReactNode;
}

/** A post's pictures and words, placed by its shape. On a phone the words are always under. */
export function ShapeLayout({ shape, pictures, words }: ShapeLayoutProps) {
  return (
    <div className="@container">
      <div
        className={cn("grid grid-cols-1 items-start gap-4.5 @min-[35rem]:gap-6", COLUMNS[shape])}
      >
        {/* A story as wide as the phone would push the words off the screen. */}
        <div className={cn("w-full min-w-0", shape === "story" && "mx-auto max-w-65")}>
          {pictures}
        </div>
        <div className="grid min-w-0 content-start gap-4.5">{words}</div>
      </div>
    </div>
  );
}
