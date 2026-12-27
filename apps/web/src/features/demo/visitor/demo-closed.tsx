import { Navigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { WelcomeLayout } from "@/features/auth/layout/welcome-layout";
import { plainSubmit } from "@/features/auth/plain-form";
import { useAgency } from "@/shared/agency/agency-context";
import { Button } from "@/shared/ui/button";

/** Shown by the personal link and by the demo itself, once it is over. */
export function DemoEnded({ contactUrl }: { contactUrl: string }) {
  const { t } = useTranslation();
  return (
    <WelcomeLayout title={t("demo.ended.title")} lede={t("demo.ended.body")}>
      <ContactLink href={contactUrl}>{t("demo.ended.ask")}</ContactLink>
    </WelcomeLayout>
  );
}

/** Someone at the demo's address without a session: there is no form to sign in with. */
export function DemoDoor({ contactUrl }: { contactUrl: string }) {
  const { t } = useTranslation();
  return (
    <WelcomeLayout title={t("demo.door.title")} lede={t("demo.door.body")}>
      <ContactLink href={contactUrl}>{t("demo.talkToUs")}</ContactLink>
    </WelcomeLayout>
  );
}

/** The pass in the address no longer works. A demo that worked is on screen before this is. */
export function DemoEntryPage() {
  const { demoCopy } = useAgency();
  return demoCopy ? <DemoDoor contactUrl={demoCopy.contactUrl} /> : <Navigate to="/" replace />;
}

function ContactLink({ href, children }: { href: string; children: string }) {
  return (
    <Button asChild size="lg" className={plainSubmit}>
      <a href={href} target="_blank" rel="noreferrer">
        {children}
      </a>
    </Button>
  );
}
