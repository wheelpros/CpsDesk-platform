import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";
import { isolate } from "@/shared/lib/bidi";
import { RequestNotice } from "./request-notice";

/** Replaces the Register form once the request is in. */
export function RequestSent({ name, withGoogle }: { name: string; withGoogle?: boolean }) {
  const { t } = useTranslation();
  const agency = useAgencyName();
  return (
    <RequestNotice title={t("auth.requestSentTitle")}>
      {t(withGoogle ? "auth.requestSentWithGoogle" : "auth.requestSent", {
        name: isolate(name),
        agency,
      })}
    </RequestNotice>
  );
}
