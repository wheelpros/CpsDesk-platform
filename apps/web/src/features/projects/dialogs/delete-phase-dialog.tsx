import { DeleteDialog } from "./delete-dialog";
import { projectsApi } from "../projects-api";

interface DeletePhaseDialogProps {
  projectId: string;
  phase: { id: string; title: string };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}

/** Deletes the phase, its team and its files. */
export function DeletePhaseDialog({ projectId, phase, ...dialog }: DeletePhaseDialogProps) {
  return (
    <DeleteDialog
      {...dialog}
      copy="projects.phases"
      name={phase.title}
      remove={() => projectsApi.deletePhase(projectId, phase.id)}
    />
  );
}
