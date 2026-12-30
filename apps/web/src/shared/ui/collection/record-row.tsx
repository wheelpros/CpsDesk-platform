import type { CollectionRecord } from "./collection-record";

/** Columns from a tablet up; on a phone the date and badges sit under the name. */
export function RecordRow({ record }: { record: CollectionRecord }) {
  const { picture, name, facts, kind, date, status, actions } = record;
  return (
    <li className="relative grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-3.5 py-3 tablet:grid-cols-[2.75rem_minmax(0,1fr)_minmax(0,9.5rem)_minmax(0,15rem)_auto] tablet:gap-x-4">
      <span className="size-11 overflow-hidden rounded-control max-tablet:row-span-2 max-tablet:self-start">
        {picture.row}
      </span>
      <div className="grid min-w-0 gap-0.5">
        {name}
        <span className="truncate text-xs text-ink-muted">{facts}</span>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 max-tablet:col-start-2 max-tablet:row-start-2 tablet:contents">
        <div className="grid min-w-0 text-xs text-ink-muted">
          {kind && <span className="truncate text-[13px] text-ink max-tablet:hidden">{kind}</span>}
          {date}
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 tablet:justify-end">
          {status}
        </div>
      </div>
      <span className="relative z-10 flex max-tablet:col-start-3 max-tablet:row-span-2 max-tablet:row-start-1 tablet:col-start-5">
        {actions}
      </span>
    </li>
  );
}
