import type { ReactNode } from "react";

interface FormGroupsProps<F extends { id: string; status: S }, S extends string> {
  forms: readonly F[];
  /** The order the sections come in. */
  statuses: readonly S[];
  heading: (status: S) => string;
  count: (status: S) => number;
  children: (forms: F[], label: string) => ReactNode;
}

/** One page of forms under a titled section per status. The count is of the whole list, not the page. */
export function FormGroups<F extends { id: string; status: S }, S extends string>({
  forms,
  statuses,
  heading,
  count,
  children,
}: FormGroupsProps<F, S>) {
  return statuses.map((status) => {
    const group = forms.filter((form) => form.status === status);
    if (!group.length) return null;
    const title = heading(status);
    return (
      <section key={status} aria-labelledby={`forms-${status}`} className="mb-7">
        <h2
          id={`forms-${status}`}
          className="mb-3 flex items-baseline gap-2 text-[17px] font-bold tablet:text-lg"
        >
          {title}
          <span className="text-sm font-normal text-ink-muted tabular-nums">{count(status)}</span>
        </h2>
        {children(group, title)}
      </section>
    );
  });
}
