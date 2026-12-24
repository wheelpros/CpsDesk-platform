import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { startClarity } from "./clarity";
import { projectIdQuery } from "./project-id";
import { useRecordingChoice } from "./recording-choice";

/** Whether this site can record sessions, and what was answered in this browser. */
export function useSessionRecording() {
  const { data: projectId } = useQuery(projectIdQuery);
  return { projectId: projectId ?? null, choice: useRecordingChoice() };
}

/** Records the signed-in app once the person agrees. The sign-in pages never start it. */
export function useRecordWhenAllowed() {
  const { projectId, choice } = useSessionRecording();
  useEffect(() => {
    if (projectId && choice === "allowed") startClarity(projectId);
  }, [projectId, choice]);
}
