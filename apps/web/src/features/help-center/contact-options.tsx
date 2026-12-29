import { Link } from "@tanstack/react-router";
import { Mail, MessageCircle, MessagesSquare, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useAgency } from "@/shared/agency/agency-context";
import { whatsappLink } from "@/shared/lib/whatsapp-link";

const TILE =
  "flex h-full items-start gap-3.5 rounded-panel bg-surface p-5 shadow-card transition-colors hover:bg-nav-hover focus-visible:outline-2 focus-visible:outline-brand dark:border dark:border-line dark:shadow-none";

/** The ways to reach the agency: always Messages, and the support email and WhatsApp it gave in Settings. */
export function ContactOptions() {
  const { t } = useTranslation();
  const { email, whatsapp } = useAgency().support;
  return (
    <section aria-labelledby="help-contact">
      <h2 id="help-contact" className="mb-3 text-[17px] font-bold">
        {t("helpCenter.contact.title")}
      </h2>
      <ul className="grid gap-4 tablet:grid-cols-2 xl:grid-cols-3">
        <li>
          <Link to="/messages" className={TILE}>
            <TileText icon={MessagesSquare} title={t("nav.messages")}>
              {t("helpCenter.contact.messagesHint")}
            </TileText>
          </Link>
        </li>
        {email && (
          <li>
            <a href={`mailto:${email}`} className={TILE}>
              <TileText icon={Mail} title={t("helpCenter.contact.email")}>
                <span dir="ltr">{email}</span>
              </TileText>
            </a>
          </li>
        )}
        {whatsapp && (
          <li>
            <a
              href={whatsappLink(whatsapp)}
              target="_blank"
              rel="noopener noreferrer"
              className={TILE}
            >
              <TileText icon={MessageCircle} title={t("helpCenter.contact.whatsapp")}>
                <span dir="ltr">{whatsapp}</span>
              </TileText>
            </a>
          </li>
        )}
      </ul>
    </section>
  );
}

interface TileTextProps {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}

function TileText({ icon: Icon, title, children }: TileTextProps) {
  return (
    <>
      <span className="grid size-10.5 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="grid min-w-0 flex-1 gap-1">
        <span className="text-[15px] font-bold">{title}</span>
        <span className="text-[13px] leading-normal wrap-anywhere text-ink-muted">{children}</span>
      </span>
    </>
  );
}
