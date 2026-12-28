import { cva, type VariantProps } from "class-variance-authority";

const mark = cva("size-2.5 shrink-0", {
  variants: {
    tone: {
      waiting: "bg-accent",
      moving: "bg-brand",
      good: "bg-success",
      bad: "bg-danger",
      over: "bg-ink-faint",
    },
  },
});

export type StatusTone = NonNullable<VariantProps<typeof mark>["tone"]>;

interface StatusMarkProps {
  tone: StatusTone;
  label: string;
}

/** A status as a small coloured square and its name, so colour never says it alone. */
export function StatusMark({ tone, label }: StatusMarkProps) {
  return (
    <span className="inline-flex items-center gap-2 font-heading text-[13px] font-semibold whitespace-nowrap">
      <span aria-hidden className={mark({ tone })} />
      {label}
    </span>
  );
}
