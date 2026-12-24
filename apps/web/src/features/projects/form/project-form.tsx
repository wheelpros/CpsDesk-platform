import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { ProjectFormOptions, StaffProject } from "@cpsdesk/contracts";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useAgencyToday } from "@/shared/agency/agency-context";
import { ApiRequestError } from "@/shared/lib/api";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { useUnsavedWork } from "@/shared/ui/use-unsaved-work";
import { toast } from "@/shared/ui/sonner";
import { ImagePicker, type ImageChange } from "@/shared/ui/image-picker";
import { PROJECTS } from "../projects-queries";
import { ProjectBasicsFields } from "./project-basics-fields";
import { emptyProject, projectForm, valuesOf, type ProjectFormValues } from "./project-form-schema";
import { ProjectPeopleFields } from "./project-people-fields";
import { ProjectProgressFields } from "./project-progress-fields";
import { saveProject } from "./save-project";

interface ProjectFormProps {
  options: ProjectFormOptions;
  /** The project being edited; none for a new one. */
  project?: StaffProject;
}

/** Create or edit a project, as the original project-form.html. */
export function ProjectForm({ options, project }: ProjectFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const today = useAgencyToday();
  const queryClient = useQueryClient();
  // One key per open form: a retry after a lost answer finds the first project.
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [image, setImage] = useState<ImageChange>(null);
  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: project ? valuesOf(project) : emptyProject(today),
  });
  const unsaved = useUnsavedWork(form.formState.isDirty || image !== null);

  const save = useMutation({
    mutationFn: (values: ProjectFormValues) =>
      saveProject({ project, idempotencyKey, values, image }),
    onSuccess: async ({ id, imageFailed }, values) => {
      const name = isolate(values.title);
      if (imageFailed) toast.error(t("projects.form.imageFailed", { name }));
      else toast.success(t(project ? "projects.form.saved" : "projects.form.created", { name }));
      unsaved.release();
      await queryClient.invalidateQueries({ queryKey: PROJECTS });
      await navigate({ to: "/projects/$id", params: { id } });
    },
  });

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => save.mutate(values))}
      className="grid gap-5.5 wide:grid-cols-[minmax(0,1fr)_20rem]"
    >
      <Card aria-labelledby="project-form-details">
        <h2
          id="project-form-details"
          className="border-b border-line px-4 py-5 text-[17px] font-bold tablet:px-6"
        >
          {t("projects.form.details")}
        </h2>
        <div className="grid gap-x-7 gap-y-4.5 px-4 py-5 tablet:grid-cols-2 tablet:px-6">
          <ProjectBasicsFields form={form} options={options} project={project} />
          <ProjectProgressFields form={form} />
          <ProjectPeopleFields form={form} options={options} project={project} />
        </div>
      </Card>
      <div className="grid content-start gap-5.5">
        <Card aria-labelledby="project-form-image" className="px-4 py-5 tablet:px-6">
          <h2 id="project-form-image" className="mb-3 text-[17px] font-bold">
            {t("projects.form.image")}
          </h2>
          <ImagePicker
            label={t("projects.form.imageLabel")}
            currentUrl={project?.imageUrl ?? null}
            change={image}
            onChange={setImage}
            disabled={save.isPending}
          />
        </Card>
        {save.isError && (
          <p
            role="alert"
            className="rounded-control bg-danger-soft px-4 py-3 text-[13px] text-danger"
          >
            {saveError(save.error, t)}
          </p>
        )}
        <Button type="submit" disabled={save.isPending} aria-busy={save.isPending}>
          {t(project ? "projects.form.save" : "projects.form.create")}
        </Button>
      </div>
      <LeaveDialog when={unsaved.isUnsaved} />
    </form>
  );
}

function saveError(error: unknown, t: Parameters<typeof errorMessage>[1]) {
  if (error instanceof ApiRequestError && error.status === 409) {
    return t(
      /client/i.test(error.message) ? "projects.form.clientLockedError" : "projects.form.stale",
    );
  }
  return errorMessage(error, t, { 403: "errors.noAccess", 404: "projects.form.clientGone" });
}
