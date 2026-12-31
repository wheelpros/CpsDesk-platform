import { cn } from "@/shared/lib/cn";

/**
 * Put on the link or button that opens a record. Its press area covers the
 * whole card or row, so the picture is part of it without a second tab stop.
 */
export const recordNameClassName = cn(
  "flex w-full min-w-0 text-start text-[13px] font-bold outline-none",
  "after:absolute after:inset-0 after:rounded-[inherit]",
  "focus-visible:after:ring-3 focus-visible:after:ring-focus/40 focus-visible:after:ring-inset",
);

/** One line, cut with an ellipsis at its own end whichever way it reads. */
export function RecordName({ name }: { name: string }) {
  return (
    <bdi className="truncate" title={name}>
      {name}
    </bdi>
  );
}
