import type { CollectionRecord } from "./collection-record";

export function RecordCard({ record }: { record: CollectionRecord }) {
  const { picture, name, facts, status, date, actions } = record;
  return (
    <li className="relative flex min-w-0 flex-col rounded-panel border border-line bg-surface transition-shadow hover:shadow-card">
      <span className="h-28 w-full overflow-hidden rounded-t-[inherit]">{picture.card}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-3 pb-1.5">
        {name}
        <span className="truncate text-xs text-ink-muted">{facts}</span>
        {status && <div className="flex min-w-0 flex-wrap items-center gap-1.5">{status}</div>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-1 text-xs text-ink-muted">
          <span className="min-w-0">{date}</span>
          <span className="relative z-10 -me-1.5 flex shrink-0">{actions}</span>
        </div>
      </div>
    </li>
  );
}
