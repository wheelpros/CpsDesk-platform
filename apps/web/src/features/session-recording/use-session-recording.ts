import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { startClarity } from "./clarity";
import { clarityProjectQuery } from "./clarity-project";

/** Records the signed-in app on sites with a Clarity project. The sign-in pages never start it. */
export function useSessionRecording() {
  const { data: project } = useQuery(clarityProjectQuery);
  useEffect(() => {
    if (project) startClarity(project);
  }, [project]);
}
