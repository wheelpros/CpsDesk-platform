import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { SettingGroup } from "@/shared/ui/settings/setting-group";
import { CompanyFields } from "./company-fields";
import type { CompanyValues } from "./company-values";

interface CompanyFormProps {
  form: UseFormReturn<CompanyValues>;
  onSubmit: () => void;
}

export function CompanyForm({ form, onSubmit }: CompanyFormProps) {
  const { t } = useTranslation();
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <SettingGroup
        title={t("companySettings.company.title")}
        hint={t("companySettings.company.hint")}
      >
        <CompanyFields form={form} />
      </SettingGroup>
    </form>
  );
}
