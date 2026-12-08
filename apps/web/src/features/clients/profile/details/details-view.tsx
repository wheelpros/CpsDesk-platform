import { MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ClientProfile } from "@cpsdesk/contracts";
import { DetailField, DetailGrid } from "../../detail-field";

/** wa.me wants the number as digits only, country code first. */
const whatsappLink = (number: string) => `https://wa.me/${number.replace(/\D/g, "")}`;

export function DetailsView({ client }: { client: ClientProfile }) {
  const { t } = useTranslation();
  const owner = client.owner;
  return (
    <DetailGrid>
      <DetailField label={t("clientProfile.details.name")}>
        {owner && <bdi>{owner.name}</bdi>}
      </DetailField>
      <DetailField label={t("clientProfile.details.email")}>
        {owner && (
          <a href={`mailto:${owner.email}`} className="font-bold text-ink underline">
            <span dir="ltr">{owner.email}</span>
          </a>
        )}
      </DetailField>
      <DetailField label={t("clientProfile.details.phone")}>
        {owner?.phone && (
          <a href={`tel:${owner.phone.replace(/[^\d+]/g, "")}`} className="text-ink">
            <span dir="ltr">{owner.phone}</span>
          </a>
        )}
      </DetailField>
      <DetailField label={t("clientProfile.details.whatsapp")}>
        {owner?.whatsapp && (
          <a
            href={whatsappLink(owner.whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-bold text-success"
          >
            <MessageCircle className="size-4" aria-hidden />
            <span dir="ltr">{owner.whatsapp}</span>
          </a>
        )}
      </DetailField>
      <DetailField label={t("clientProfile.details.website")}>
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
