import { CONTENT_SORTS, CONTENT_STAGES, CONTENT_TYPES } from "@cpsdesk/contracts";
import type { TFunction } from "i18next";
import type { FilterOption } from "@/shared/ui/filter-select";

export const typeOptions = (t: TFunction) =>
  CONTENT_TYPES.map((type) => ({ value: type, label: t(`content.type.${type}`) }));

export const stageOptions = (t: TFunction) =>
  CONTENT_STAGES.map((stage) => ({ value: stage, label: t(`content.stage.${stage}`) }));

export const sortOptions = (t: TFunction): FilterOption<(typeof CONTENT_SORTS)[number]>[] =>
  CONTENT_SORTS.map((sort) => ({ value: sort, label: t(`content.sort.${sort}`) }));
