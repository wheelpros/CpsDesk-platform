import { useSignedInUser } from "@/features/auth/use-session";
import { OverviewPage } from "@/features/overview/overview-page";
import { StaffDashboard } from "./staff/staff-dashboard";

/** Staff and clients share the address; each sees their own dashboard. */
export function DashboardPage() {
  const user = useSignedInUser();
  return user.kind === "client" ? <OverviewPage /> : <StaffDashboard />;
}
