import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/shared/ui/page-header";

interface FormHeadingProps {
  title: string;
  /** What the contract is called so far, and its number. */
  description: ReactNode;
  actions?: ReactNode;
}

export function FormHeading({ title, description, actions }: FormHeadingProps) {
  const { t } = useTranslation();
  return (
    <PageHeader
      title={title}
      description={description}
      back={{
        to: "/documents",
        search: { tab: "contracts" },
        label: t("contracts.backToList"),
      }}
      actions={actions}
    />
  );
}
