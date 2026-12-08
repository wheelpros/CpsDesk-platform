import type { LucideIcon } from "lucide-react";

interface Fact {
  icon: LucideIcon;
  value: string | number;
  label: string;
}

/** A row of numbers about a form, four at most. */
export function FactTiles({ facts }: { facts: readonly Fact[] }) {
  return (
    <dl
      data-count={facts.length}
      className="grid grid-cols-3 gap-2 data-[count=4]:grid-cols-2 tablet:gap-3 tablet:data-[count=4]:grid-cols-4"
    >
      {facts.map(({ icon: Icon, value, label }) => (
        <div
          key={label}
          className="flex flex-col items-center gap-1 rounded-2xl bg-[color-mix(in_srgb,var(--tint)_9%,var(--surface))] px-1.5 py-3.5 text-center"
        >
          <dt className="order-2 text-xs text-ink/80">{label}</dt>
          <dd className="order-1 grid justify-items-center gap-1 text-xl font-bold tabular-nums">
            <Icon className="size-5 text-(--tint)" aria-hidden />
            <span dir="ltr">{value}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
