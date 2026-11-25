import { useSignedInUser } from "@/features/auth/use-session";
import { ClientFormsPage } from "./client/client-forms-page";
import { StaffFormsPage } from "./staff/staff-forms-page";

/** One address for both: staff build and review forms, clients answer them. */
export function FormsPage() {
  const user = useSignedInUser();
  return user.kind === "client" ? <ClientFormsPage /> : <StaffFormsPage />;
}
