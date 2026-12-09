import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { Combobox } from "@/shared/ui/combobox";
import { inquiryPageQuery } from "../inquiries-queries";
import type { LeadList } from "../leads/use-lead-list";

/** Inquiries are looked up on the server as the person types, since there may be many. */
export function InquiryFilter({ list }: { list: LeadList }) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const q = useDebouncedValue(typed.trim());
  const found = useQuery({ ...inquiryPageQuery({ page: 1, q: q || undefined }), enabled: open });
  const [chosenTitle, setChosenTitle] = useState<string | null>(null);
  return (
    <Combobox
      label={t("inquiries.filters.inquiry")}
      placeholder={(list.inquiry && chosenTitle) || t("inquiries.filters.inquiry")}
      searchPlaceholder={t("inquiries.filters.searchInquiries")}
      emptyText={t("inquiries.filters.noInquiries")}
      remoteSearch={{ value: typed, onChange: setTyped }}
      onOpenChange={setOpen}
      options={[
        { value: "", label: t("inquiries.filters.anyInquiry") },
        ...(found.data?.items ?? []).map((item) => ({ value: item.id, label: item.title })),
      ]}
      onSelect={(option) => {
        setChosenTitle(option.value ? option.label : null);
        list.setInquiry(option.value || null);
      }}
      className="min-w-0 flex-1 font-bold text-ink tablet:w-auto tablet:max-w-64 tablet:flex-none"
    />
  );
}
