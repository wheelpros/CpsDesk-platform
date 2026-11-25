import { useSignedInUser } from "@/features/auth/use-session";
import { ClientFilesPage } from "./client/client-files-page";
import { StaffFilesPage } from "./staff/staff-files-page";

/** One address for both: staff keep and share files, clients open what was shared. */
export function FilesPage() {
  const user = useSignedInUser();
  return user.kind === "client" ? <ClientFilesPage /> : <StaffFilesPage />;
}
