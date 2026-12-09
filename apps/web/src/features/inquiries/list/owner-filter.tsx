import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Combobox } from "@/shared/ui/combobox";
import { inquiryPageQuery } from "../inquiries-queries";

interface OwnerFilterProps {
  value: string | null;
  onChange: (owner: string | null) => void;
}

/** The people who own an inquiry, as the list reports them. */
export function OwnerFilter({ value, onChange }: OwnerFilterProps) {
  const { t } = useTranslation();
  const owners = useQuery(inquiryPageQuery({ page: 1 })).data?.owners ?? [];
  return (
    <Combobox
      label={t("inquiries.filters.owner")}
      placeholder={owners.find((owner) => owner.id === value)?.name ?? t("inquiries.filters.owner")}
      searchPlaceholder={t("inquiries.filters.searchPeople")}
      emptyText={t("inquiries.filters.noPeople")}
      options={[
        { value: "", label: t("inquiries.filters.anyOwner") },
        ...owners.map((owner) => ({ value: owner.id, label: owner.name })),
      ]}
      onSelect={(option) => onChange(option.value || null)}
      className="min-w-0 flex-1 font-bold text-ink tablet:w-auto tablet:max-w-56 tablet:flex-none"
    />
  );
}
