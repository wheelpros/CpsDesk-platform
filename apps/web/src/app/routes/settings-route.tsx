import { useCan } from "@/features/auth/use-session";
import { SettingsPage } from "@/features/settings/settings-page";
import { ComingSoonPage } from "../coming-soon-page";

/** Other staff have nothing to set here yet. */
export function SettingsRoute() {
  return useCan()("settings.manage") ? <SettingsPage /> : <ComingSoonPage />;
}
