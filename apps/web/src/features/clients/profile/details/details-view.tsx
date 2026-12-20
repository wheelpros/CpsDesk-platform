import { MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ClientProfile } from "@cpsdesk/contracts";
import { LegalNameHelp } from "@/features/company/details/legal-name-help";
import { DetailField, DetailGrid } from "../../detail-field";

/** wa.me wants the number as digits only, country code first. */
const whatsappLink = (number: string) => `https://wa.me/${number.replace(/\D/g, "")}`;

export function DetailsView({ client }: { client: ClientProfile }) {
  const { t } = useTranslation();
  return (
    <DetailGrid>
      <DetailField label={t("companySettings.company.name")}>
        <bdi>{client.name}</bdi>
      </DetailField>
      <DetailField
        label={
          <span className="inline-flex items-center gap-1">
            {t("companySettings.company.legalName")}
            <LegalNameHelp />
          </span>
        }
      >
        {client.legalName && <bdi>{client.legalName}</bdi>}
      </DetailField>
      <DetailField label={t("clientProfile.details.phone")}>
        {client.phone && (
          <a href={`tel:${client.phone.replace(/[^\d+]/g, "")}`} className="text-ink">
            <span dir="ltr">{client.phone}</span>
          </a>
        )}
      </DetailField>
      <DetailField label={t("clientProfile.details.whatsapp")}>
        {client.whatsapp && (
          <a
            href={whatsappLink(client.whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-bold text-success"
          >
            <MessageCircle className="size-4" aria-hidden />
            <span dir="ltr">{client.whatsapp}</span>
          </a>
        )}
      </DetailField>
      <DetailField label={t("clientProfile.details.website")} wide>
        {client.website && (
          <a
            href={client.website}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold break-all text-ink underline"
          >
            <span dir="ltr">{client.website.replace(/^https?:\/\//, "")}</span>
          </a>
        )}
      </DetailField>
      <DetailField label={t("clientProfile.details.about")} wide>
        {client.description && <bdi className="whitespace-pre-line">{client.description}</bdi>}
      </DetailField>
    </DetailGrid>
  );
}
