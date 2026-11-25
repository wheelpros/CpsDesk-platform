import { DeleteDialog } from "./delete-dialog";
import { projectsApi } from "../projects-api";

interface DeleteProjectDialogProps {
  project: { id: string; title: string };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}

/** Deletes the project, its phases and every file on them. */
export function DeleteProjectDialog({ project, ...dialog }: DeleteProjectDialogProps) {
  return (
    <DeleteDialog
      {...dialog}
      copy="projects"
      name={project.title}
      remove={() => projectsApi.delete(project.id)}
    />
  );
}
