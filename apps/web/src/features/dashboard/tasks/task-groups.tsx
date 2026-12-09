import { Fragment, type ReactNode } from "react";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { GroupLabel } from "./task-cells";
import type { FilterCounts, StatusGroup } from "./task-list";

export interface TaskColumn<T> {
  header: string;
  /** Such as a fixed width; the first column takes what is left. */
  className?: string;
  /** The body cells' class; the first column's is kept to the space left by default. */
  cellClassName?: string;
  cell: (item: T) => ReactNode;
}

interface TaskGroupsProps<T> {
  groups: StatusGroup<T>[];
  counts: FilterCounts;
  keyOf: (item: T) => string;
  columns: readonly TaskColumn<T>[];
  /** The same item as a card on a phone. */
  card: (item: T) => ReactNode;
}

/** A page of tasks under their status headings: a table on wider screens, cards on a phone. */
export function TaskGroups<T>(props: TaskGroupsProps<T>) {
  return useIsPhone() ? <PhoneGroups {...props} /> : <TableGroups {...props} />;
}

function TableGroups<T>({ groups, counts, keyOf, columns }: TaskGroupsProps<T>) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead key={column.header} className={column.className}>
              {column.header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {groups.map((group) => (
          <Fragment key={group.status}>
            <TableRow className="bg-canvas/60">
              <TableHead colSpan={columns.length} scope="colgroup" className="py-2">
                <GroupLabel status={group.status} count={counts[group.status]} />
              </TableHead>
            </TableRow>
            {group.rows.map((item) => (
              <TableRow key={keyOf(item)}>
                {columns.map((column, i) => (
                  <TableCell
                    key={column.header}
                    className={column.cellClassName ?? (i === 0 ? "max-w-0" : undefined)}
                  >
                    {column.cell(item)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </Fragment>
        ))}
      </TableBody>
    </Table>
  );
}

function PhoneGroups<T>({ groups, counts, keyOf, card }: TaskGroupsProps<T>) {
  return (
    <div className="grid gap-4 px-4 py-4">
      {groups.map((group) => (
        <section key={group.status} className="grid gap-2">
          <h3>
            <GroupLabel status={group.status} count={counts[group.status]} />
          </h3>
          <ul className="grid gap-2.5">
            {group.rows.map((item) => (
              <li key={keyOf(item)} className="grid gap-2.5 rounded-xl border border-line p-3">
                {card(item)}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
