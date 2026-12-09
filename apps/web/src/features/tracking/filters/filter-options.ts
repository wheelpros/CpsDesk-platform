import { AUDIT_AREAS, type AuditArea, type AuditFilters } from "@cpsdesk/contracts";
import type { TFunction } from "i18next";
import type { ComboboxOption } from "@/shared/ui/combobox";
import type { FilterOption } from "@/shared/ui/filter-select";
import { TIME_RANGES, VIAS, type TimeRange } from "./tracking-search";

type Via = (typeof VIAS)[number];

export const areaOptions = (t: TFunction): FilterOption<AuditArea>[] =>
  AUDIT_AREAS.map((area) => ({ value: area, label: t(`tracking.areas.${area}`) }));

export const viaOptions = (t: TFunction): FilterOption<Via>[] =>
  VIAS.map((via) => ({ value: via, label: t(`tracking.ways.${via}`) }));

export const timeOptions = (t: TFunction): FilterOption<TimeRange>[] =>
  TIME_RANGES.map((range) => ({ value: range, label: t(`tracking.filters.ranges.${range}`) }));

type Person = AuditFilters["people"][number];

function roleOf(person: Person, t: TFunction): string {
  if (person.removed) return t("tracking.removed");
  if (person.kind === "client") return person.company ?? t("tracking.clientRole");
  return person.role ? t(`roles.${person.role}`) : "";
}

/** Staff first, then clients, then people since removed; each with their role or company. */
export function personOptions(people: readonly Person[], t: TFunction): ComboboxOption[] {
  const rank = (person: Person) => (person.removed ? 2 : person.kind === "client" ? 1 : 0);
  return [...people]
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))
    .map((person) => ({ value: person.id, label: person.name, hint: roleOf(person, t) }));
}
