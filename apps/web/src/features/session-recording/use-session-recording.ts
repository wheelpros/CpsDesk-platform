import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useAgency } from "@/shared/agency/agency-context";
import { startClarity } from "./clarity";
import { clarityProjectQuery } from "./clarity-project";

/**
 * Records the signed-in app on sites with a Clarity project. The sign-in pages
 * never start it. The main demo shows its text because all of it is sample
 * data. A visitor's own demo carries their name and what they write, so it is masked.
 */
export function useSessionRecording() {
  const { data: project } = useQuery(clarityProjectQuery);
  const { demoCopy } = useAgency();
  const hidesText = demoCopy !== null;
  useEffect(() => {
    if (project) startClarity({ ...project, showsText: project.showsText && !hidesText });
  }, [project, hidesText]);
}
