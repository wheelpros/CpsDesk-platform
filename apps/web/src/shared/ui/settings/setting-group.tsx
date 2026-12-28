import { useId, type ReactNode } from "react";

interface SettingGroupProps {
  title: string;
  hint?: string;
  /** Under the hint, such as how many places are used. */
  aside?: ReactNode;
  children: ReactNode;
}

/** What a group of settings is about at the start, its fields across the rest of the row. */
export function SettingGroup({ title, hint, aside, children }: SettingGroupProps) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="grid gap-x-12 gap-y-5 border-t border-line px-5 py-6 first:border-t-0 tablet:px-7 wide:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]"
    >
      <div>
        <h3 id={titleId} className="text-base font-bold">
          {title}
        </h3>
        {hint && <p className="mt-1 text-[13px] leading-normal text-ink-muted">{hint}</p>}
        {aside}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
