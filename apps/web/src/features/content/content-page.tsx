import { useSignedInUser } from "@/features/auth/use-session";
import { ClientContentPage } from "./client/client-content-page";
import { StaffContentPage } from "./list/staff-content-page";

/** One address for both: staff write and schedule posts, clients see and approve theirs. */
export function ContentPage() {
  const user = useSignedInUser();
  return user.kind === "client" ? <ClientContentPage /> : <StaffContentPage />;
}
