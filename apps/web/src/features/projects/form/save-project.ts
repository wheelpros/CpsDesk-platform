import type { StaffProject } from "@cpsdesk/contracts";
import type { ImageChange } from "@/shared/ui/image-picker";
import { projectsApi } from "../projects-api";
import type { ProjectFormValues } from "./project-form-schema";

export interface ProjectSave {
  /** The project being edited; none for a new one. */
  project?: StaffProject;
  idempotencyKey: string;
  values: ProjectFormValues;
  image: ImageChange;
}

export interface ProjectSaved {
  id: string;
  /** The project was saved without its picture change, which can be tried again. */
  imageFailed: boolean;
}

/**
 * Saves the project, then its picture. A picture that fails doesn't fail the
 * save: sending it again would carry a version the first save already used.
 */
export async function saveProject(save: ProjectSave): Promise<ProjectSaved> {
  const { project, values, idempotencyKey } = save;
  const { id } = project
    ? await projectsApi.update(project.id, { ...values, version: project.version })
    : await projectsApi.create({ ...values, idempotencyKey });
  try {
    await saveImage(id, save.image);
    return { id, imageFailed: false };
  } catch {
    return { id, imageFailed: true };
  }
}

async function saveImage(id: string, image: ImageChange) {
  if (image && "file" in image) await projectsApi.setImage(id, image.file);
  if (image && "remove" in image) await projectsApi.removeImage(id);
}
