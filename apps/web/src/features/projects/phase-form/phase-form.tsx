import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  PHASE_DESCRIPTION_TEXT_MAX_LENGTH,
  PHASE_LINK_MAX_LENGTH,
  PHASE_TITLE_MAX_LENGTH,
  type PhaseTeamOptions,
  type StaffPhase,
  type StaffProject,
} from "@cpsdesk/contracts";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { formatList } from "@/shared/lib/lists";
import { Button } from "@/shared/ui/button";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { toast } from "@/shared/ui/sonner";
import { useAgencyToday } from "@/app/agency-context";
import { DeletePhaseDialog } from "../delete-phase-dialog";
import { ImagePicker, type ImageChange } from "../image-picker";
import type { PhaseFileKind } from "../projects-api";
import { PROJECTS } from "../projects-queries";
import { FilesCard } from "./files-card";
import { FilesField, noFileChanges, type FileChanges } from "./files-field";
import { AudienceHeading, FormCard } from "./form-card";
import { NotesField } from "./notes-field";
import { PeopleField } from "./people-field";
import { emptyPhase, phaseForm, phaseValuesOf, type PhaseFormValues } from "./phase-form-schema";
import { saveLabelOf, visibilityOf } from "./phase-schedule";
import { SchedulingCard } from "./scheduling-card";
import { savePhase } from "./save-phase";
import { RichTextEditor } from "./rich-text-editor";

interface PhaseFormProps {
  project: StaffProject;
  people: PhaseTeamOptions["people"];
  phase?: StaffPhase;
}

/**
 * Add or edit a phase, split by who sees what: what the client sees first,
 * then what only the team sees, with scheduling and the buttons on the end
 * side (a bar at the bottom on a phone).
 */
export function PhaseForm({ project, people, phase }: PhaseFormProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [cover, setCover] = useState<ImageChange>(null);
  const [files, setFiles] = useState<Record<PhaseFileKind, FileChanges>>({
    team: noFileChanges(),
    client: noFileChanges(),
    gallery: noFileChanges(),
  });
  const [deleting, setDeleting] = useState(false);
  const form = useForm<PhaseFormValues>({
    resolver: zodResolver(phaseForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: phase ? phaseValuesOf(phase) : emptyPhase(),
  });
  const [date, publishNow, title] = form.watch(["date", "publishNow", "title"]);
  const today = useAgencyToday();
  // Publish immediately hides the date, and the save sends none.
  const visibility = visibilityOf(publishNow ? null : date || null, publishNow, today);

  const projectPage = () => navigate({ to: "/projects/$id", params: { id: project.id } });
  const save = useMutation({
    mutationFn: (values: PhaseFormValues) =>
      savePhase({ projectId: project.id, phase, idempotencyKey, values, cover, files }),
    onSuccess: async ({ id, failedFiles }, values) => {
      if (failedFiles.length) {
        toast.error(
          t("projects.phaseForm.filesFailed", {
            names: formatList(failedFiles.map(isolate), i18n.language),
          }),
        );
      } else {
        toast.success(t("projects.phaseForm.saved", { name: isolate(values.title) }));
      }
      await queryClient.invalidateQueries({ queryKey: PROJECTS });
      await navigate({
        to: "/projects/$id/phases/$phaseId",
        params: { id: project.id, phaseId: id },
      });
    },
  });

  const { errors } = form.formState;
  const errorOf = (name: "title" | "link" | "notes") => errors[name] && t(errors[name].message!);
  const field = (name: "title" | "link" | "notes") =>
    form.register(name, { onChange: () => form.clearErrors(name as "title") });
  const setFilesOf = (kind: PhaseFileKind) => (changes: FileChanges) =>
    setFiles((current) => ({ ...current, [kind]: changes }));

  const cancel = () =>
    phase
      ? navigate({
          to: "/projects/$id/phases/$phaseId",
          params: { id: project.id, phaseId: phase.id },
        })
      : projectPage();
  const saveLabel = t(saveLabelOf(Boolean(phase), visibility));
  const deleteButton = phase?.can.delete && (
    <Button type="button" variant="ghost" className="text-danger" onClick={() => setDeleting(true)}>
      <Trash2 aria-hidden />
      {t("projects.phases.delete")}
    </Button>
  );

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => save.mutate(values))}
      className="grid gap-5.5 wide:grid-cols-[minmax(0,1fr)_21rem] wide:items-start"
    >
      <div className="grid min-w-0 content-start gap-4.5">
        <AudienceHeading audience="client" />
        <FormCard>
          <ImagePicker
            label={t("projects.phaseForm.cover")}
            currentUrl={phase?.cover?.url ?? null}
            change={cover}
            onChange={setCover}
            disabled={save.isPending}
            frameClassName="aspect-auto h-44"
          />
          <FormField label={t("projects.phaseForm.title")} error={errorOf("title")}>
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                dir="auto"
                maxLength={PHASE_TITLE_MAX_LENGTH}
                aria-required
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...field("title")}
              />
            )}
          </FormField>
          <Controller
            control={form.control}
            name="description"
            render={({ field: description }) => (
              <div className="grid gap-2">
                <span id="phase-description-label" className="text-[13px]">
                  {t("projects.phaseForm.description")}
                </span>
                <RichTextEditor
                  value={description.value}
                  onChange={description.onChange}
                  labelId="phase-description-label"
                  maxText={PHASE_DESCRIPTION_TEXT_MAX_LENGTH}
                />
              </div>
            )}
          />
          <FormField
            label={t("projects.phaseForm.link")}
            error={errorOf("link")}
            hint={t("projects.phaseForm.linkHint")}
          >
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                type="url"
                dir="ltr"
                maxLength={PHASE_LINK_MAX_LENGTH}
                placeholder="https://"
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...field("link")}
              />
            )}
          </FormField>
          <div className="grid gap-1">
            <h3 className="text-[13px]">{t("projects.phaseForm.clientFiles")}</h3>
            <p className="text-xs text-ink-muted">{t("projects.phaseForm.clientFilesHint")}</p>
          </div>
          <FilesField
            uploadLabel={t("projects.files.addClientFiles")}
            hint={t("projects.files.documentHint")}
            accepts="documents"
            existing={phase?.clientFiles ?? []}
            changes={files.client}
            onChange={setFilesOf("client")}
            disabled={save.isPending}
          />
        </FormCard>

        <AudienceHeading audience="team" />
        <FormCard id="phase-people" title={t("projects.phaseForm.people")}>
          <Controller
            control={form.control}
            name="teammates"
            render={({ field: teammates }) => (
              <PeopleField
                people={people}
                value={teammates.value}
                onChange={teammates.onChange}
                phase={phase}
              />
            )}
          />
        </FormCard>
        <FilesCard phase={phase} files={files} onFiles={setFilesOf} disabled={save.isPending} />
        <FormCard>
          <NotesField
            form={form}
            editable={!phase || phase.can.editNotes}
            error={errorOf("notes")}
          />
        </FormCard>
        {deleteButton && <div className="tablet:hidden">{deleteButton}</div>}
      </div>

      <div className="grid content-start gap-4 wide:sticky wide:top-4">
        <SchedulingCard form={form} visibility={visibility} />
        {save.isError && (
          <p
            role="alert"
            className="rounded-control bg-danger-soft px-4 py-3 text-[13px] text-danger"
          >
            {save.error instanceof ApiRequestError && save.error.status === 409
              ? t("projects.phaseForm.stale")
              : errorMessage(save.error, t, { 403: "errors.noAccess" })}
          </p>
        )}
        <div className="hidden gap-2 rounded-panel bg-surface p-4 shadow-card tablet:grid dark:border dark:border-line dark:shadow-none">
          <Button type="submit" disabled={save.isPending} aria-busy={save.isPending}>
            {saveLabel}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={save.isPending}
            onClick={() => void cancel()}
          >
            {t("projects.phaseForm.discard")}
          </Button>
          {deleteButton}
        </div>
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 flex gap-2 border-t border-line bg-surface px-4 py-3 tablet:hidden">
        <Button
          type="button"
          variant="secondary"
          className="flex-1"
          disabled={save.isPending}
          onClick={() => void cancel()}
        >
          {t("projects.phaseForm.discard")}
        </Button>
        <Button
          type="submit"
          className="flex-[1.6]"
          disabled={save.isPending}
          aria-busy={save.isPending}
        >
          {saveLabel}
        </Button>
      </div>

      {phase && (
        <DeletePhaseDialog
          projectId={project.id}
          phase={{ id: phase.id, title: title || phase.title }}
          open={deleting}
          onOpenChange={setDeleting}
          onDeleted={() => void projectPage()}
        />
      )}
    </form>
  );
}
