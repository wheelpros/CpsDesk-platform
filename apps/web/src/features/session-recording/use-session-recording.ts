import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { startClarity } from "./clarity";
import { projectIdQuery } from "./project-id";

/** Records the signed-in app on sites with a Clarity project. The sign-in pages never start it. */
export function useSessionRecording() {
  const { data: projectId } = useQuery(projectIdQuery);
  useEffect(() => {
    if (projectId) startClarity(projectId);
  }, [projectId]);
}
