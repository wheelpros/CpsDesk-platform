import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { PhaseFileKind, PhaseTeamOptions, StaffPhase, StaffProject } from "@cpsdesk/contracts";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { formatList } from "@/shared/lib/lists";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { useAgencyToday } from "@/shared/agency/agency-context";
import { DeletePhaseDialog } from "../dialogs/delete-phase-dialog";
import type { ImageChange } from "@/shared/ui/image-picker";
import { PROJECTS } from "../projects-queries";
import { ClientSection } from "./client-section";
import { FilesCard } from "./files/files-card";
import { noFileChanges, type FileChanges } from "@/shared/ui/files/files-field";
import { AudienceHeading, FormCard } from "./form-card";
import { NotesField } from "./notes/notes-field";
import { PeopleField } from "./people/people-field";
import { PhaseFormBar, PhaseFormPanel } from "./phase-form-actions";
import { emptyPhase, phaseForm, phaseValuesOf, type PhaseFormValues } from "./phase-form-schema";
import { saveLabelOf, visibilityOf } from "./schedule/phase-schedule";
import { SchedulingCard } from "./schedule/scheduling-card";
import { savePhase } from "./save-phase";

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

  const notesError = form.formState.errors.notes?.message;
  const setFilesOf = (kind: PhaseFileKind) => (changes: FileChanges) =>
    setFiles((current) => ({ ...current, [kind]: changes }));

  const cancel = () =>
    phase
      ? navigate({
          to: "/projects/$id/phases/$phaseId",
          params: { id: project.id, phaseId: phase.id },
        })
      : projectPage();
  const actions = {
    saveLabel: t(saveLabelOf(Boolean(phase), visibility)),
    pending: save.isPending,
    onCancel: () => void cancel(),
  };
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
        <ClientSection
          form={form}
          phase={phase}
          cover={cover}
          onCover={setCover}
          files={files.client}
          onFiles={setFilesOf("client")}
          disabled={save.isPending}
        />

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
            error={notesError && t(notesError)}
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
        <PhaseFormPanel {...actions}>{deleteButton}</PhaseFormPanel>
      </div>

      <PhaseFormBar {...actions} />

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
