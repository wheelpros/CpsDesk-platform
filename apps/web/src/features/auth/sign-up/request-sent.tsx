import { useEffect, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";
import { isolate } from "@/shared/lib/bidi";
import { PlainAuthLayout } from "../layout/auth-layout";

/**
 * Replaces the Register form once the request is in. The button that had the
 * focus is gone, so the heading takes it, which also reads the result out.
 */
export function RequestSent({ name, switchPrompt }: { name: string; switchPrompt: ReactNode }) {
  const { t } = useTranslation();
  const agencyName = useAgencyName();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  return (
    <PlainAuthLayout title={t("auth.requestSentTitle")} hasOwnHeading switchPrompt={switchPrompt}>
      <h1
        ref={heading}
        tabIndex={-1}
        aria-describedby="request-sent-next"
        className="text-2xl font-bold outline-none"
      >
        {t("auth.requestSentTitle")}
      </h1>
      <p id="request-sent-next" className="mt-2 text-sm leading-normal text-ink-muted">
        {t("auth.requestSent", { name: isolate(name), agency: agencyName })}
      </p>
    </PlainAuthLayout>
  );
}
