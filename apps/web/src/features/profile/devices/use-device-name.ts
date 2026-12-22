import type { SignedInDevice } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";

/** "Chrome on Windows", as far as the browser told us. */
export function useDeviceName() {
  const { t } = useTranslation();
  return ({ browser, system }: Pick<SignedInDevice, "browser" | "system">): string => {
    if (browser && system) return t("profile.devices.name", { browser, system });
    return browser ?? system ?? t("profile.devices.unknown");
  };
}
