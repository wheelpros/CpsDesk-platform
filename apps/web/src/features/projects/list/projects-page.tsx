import { useSignedInUser } from "@/features/auth/use-session";
import { ClientProjectsPage } from "../client/client-projects-page";
import { StaffProjectsPage } from "./staff-projects-page";

/** One address for both: staff manage projects, clients follow theirs. */
export function ProjectsPage() {
  const user = useSignedInUser();
  return user.kind === "client" ? <ClientProjectsPage /> : <StaffProjectsPage />;
}
