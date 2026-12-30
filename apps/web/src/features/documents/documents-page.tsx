import { useSignedInUser } from "@/features/auth/use-session";
import { ClientDocuments } from "./client-documents";
import { StaffDocuments } from "./staff-documents";

/** One address for both: staff keep and share documents, clients open what is theirs. */
export function DocumentsPage() {
  const user = useSignedInUser();
  return user.kind === "client" ? <ClientDocuments /> : <StaffDocuments />;
}
