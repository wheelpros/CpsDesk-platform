import { ComingSoonPage } from "@/app/coming-soon-page";
import { useSignedInUser } from "@/features/auth/use-session";
import { StaffProjectsPage } from "./staff-projects-page";

/** One address for both: staff manage projects, clients follow theirs. */
export function ProjectsPage() {
  const user = useSignedInUser();
  return user.kind === "client" ? <ComingSoonPage /> : <StaffProjectsPage />;
}
