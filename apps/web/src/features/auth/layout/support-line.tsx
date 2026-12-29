import { useTranslation } from "react-i18next";
import { useAgency } from "@/shared/agency/agency-context";
import { whatsappLink } from "@/shared/lib/whatsapp-link";

const linkClass = "font-bold wrap-anywhere text-brand hover:underline";

/** The agency's support email and WhatsApp, for someone who can't sign in. Nothing when it gave neither. */
export function SupportLine() {
  const { t } = useTranslation();
  const { email, whatsapp } = useAgency().support;
  if (!email && !whatsapp) return null;
  return (
    <p className="mt-6.5 flex flex-wrap justify-center gap-x-3 gap-y-1 text-center text-[13px] text-ink-muted">
      <span>{t("auth.needHelp")}</span>
      {email && (
        <a href={`mailto:${email}`} className={linkClass}>
          <span dir="ltr">{email}</span>
        </a>
      )}
      {whatsapp && (
        <a
          href={whatsappLink(whatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          {t("helpCenter.contact.whatsapp")}
        </a>
      )}
    </p>
  );
}
