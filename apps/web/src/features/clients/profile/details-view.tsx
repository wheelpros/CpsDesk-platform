import { MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ClientProfile } from "@cpsdesk/contracts";
import { DetailField, DetailGrid } from "../detail-field";

/** wa.me wants the number as digits only, country code first. */
export const whatsappLink = (number: string) => `https://wa.me/${number.replace(/\D/g, "")}`;

export function DetailsView({ client }: { client: ClientProfile }) {
  const { t } = useTranslation();
  const owner = client.owner;
  return (
    <DetailGrid>
      <DetailField label={t("clientProfile.details.name")}>
        {owner && <span dir="auto">{owner.name}</span>}
      </DetailField>
      <DetailField label={t("clientProfile.details.email")}>
        {owner && (
          <a dir="ltr" href={`mailto:${owner.email}`} className="font-bold text-ink underline">
            {owner.email}
          </a>
        )}
      </DetailField>
      <DetailField label={t("clientProfile.details.phone")}>
        {owner?.phone && (
          <a dir="ltr" href={`tel:${owner.phone.replace(/[^\d+]/g, "")}`} className="text-ink">
            {owner.phone}
          </a>
        )}
      </DetailField>
      <DetailField label={t("clientProfile.details.whatsapp")}>
        {owner?.whatsapp && (
          <a
            dir="ltr"
            href={whatsappLink(owner.whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-bold text-success"
          >
            <MessageCircle className="size-4" aria-hidden />
            {owner.whatsapp}
          </a>
        )}
      </DetailField>
      <DetailField label={t("clientProfile.details.website")}>
        {client.website && (
          <a
            dir="ltr"
            href={client.website}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold break-all text-ink underline"
          >
            {client.website.replace(/^https?:\/\//, "")}
          </a>
        )}
      </DetailField>
      <DetailField label={t("clientProfile.details.about")} wide>
        {client.description && (
          <span dir="auto" className="whitespace-pre-line">
            {client.description}
          </span>
        )}
      </DetailField>
    </DetailGrid>
  );
}
