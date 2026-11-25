import {
  LIBRARY_KINDS,
  LIBRARY_SORTS,
  type KindCounts,
  type LibraryKind,
} from "@cpsdesk/contracts";
import type { TFunction } from "i18next";
import type { FileSort } from "./use-file-filters";

export interface FilterOption<V extends string> {
  value: V;
  label: string;
  count?: number;
}

/** Only the types there are files of, with how many, and the one chosen. */
export function kindOptions(
  t: TFunction,
  counts: KindCounts | undefined,
  chosen: LibraryKind | null,
): FilterOption<LibraryKind>[] {
  return LIBRARY_KINDS.filter((kind) => counts?.[kind] || kind === chosen).map((kind) => ({
    value: kind,
    label: t(`files.kind.${kind}`),
    count: counts?.[kind] ?? 0,
  }));
}

export const statusOptions = <S extends string>(
  t: TFunction,
  statuses: readonly S[],
): FilterOption<S>[] =>
  statuses.map((status) => ({ value: status, label: t(`files.status.${status}`) }));

export const sortOptions = (t: TFunction): FilterOption<FileSort>[] =>
  LIBRARY_SORTS.map((sort) => ({ value: sort, label: t(`files.sort.${sort}`) }));
