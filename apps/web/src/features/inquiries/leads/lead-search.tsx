import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Input } from "@/shared/ui/input";
import type { LeadList } from "./use-lead-list";

/** Finds a lead by name, email or phone. */
export function LeadSearch({ list }: { list: LeadList }) {
  const { t } = useTranslation();
  return (
    <Input
      type="search"
      icon={Search}
      dir="auto"
      value={list.typed}
      onChange={(event) => list.search(event.target.value)}
      placeholder={t("inquiries.searchLeads")}
      aria-label={t("inquiries.searchLeads")}
      className="min-w-52 flex-1"
    />
  );
}
