import type { ReactNode } from "react";
import type { CollectionView } from "@/shared/ui/view-switch";
import type { ContentFilters } from "./use-content-filters";

export interface ContentToolbarProps {
  filters: ContentFilters;
  total: number | undefined;
  view: CollectionView;
  onView: (view: CollectionView) => void;
  /** Staff only: the client picker, after the type and stage. */
  client?: ReactNode;
}
