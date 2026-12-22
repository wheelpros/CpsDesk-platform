import type { RegistrationStatus } from "@cpsdesk/contracts";
import { Info, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";

interface RegistrationHintProps {
  applicationId: string;
  method?: "direct" | "directory";
  registrations?: RegistrationStatus;
}

/** Registration is independent of the Director's choice to allow the app. */
export function RegistrationHint({ applicationId, registrations, method }: RegistrationHintProps) {
  const { t } = useTranslation();
  if (!registrations) return null;
  const status = registrations.applications.find(
    (app) => app.applicationId === applicationId,
  )?.status;
  if (!status || status === "suspended") return null;

  const routine = status === "active" || status === "unregistered";
  if (routine && registrations.enabled) return null;

  const state = routine ? "disabled" : status;
  const Icon = routine ? Info : TriangleAlert;
  return (
    <span
      className={`mt-2 flex items-start gap-1.5 leading-relaxed ${routine ? "text-ink-muted" : "text-warn"}`}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>
        {method && (
          <span className="font-semibold">{t(`connectedApps.director.methods.${method}`)} · </span>
        )}
        {t(`connectedApps.director.registration.${state}`)}
      </span>
    </span>
  );
}
