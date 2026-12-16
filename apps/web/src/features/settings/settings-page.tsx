import { useSignedInUser } from "@/features/auth/use-session";
import { CompanySettingsPage } from "@/features/company/company-settings-page";
import { SettingsHub } from "./hub/settings-hub";

/** Settings: the agency's for staff, the company's for a client's owner. */
export function SettingsPage() {
  const user = useSignedInUser();
  return user.kind === "client" ? <CompanySettingsPage /> : <SettingsHub />;
}
