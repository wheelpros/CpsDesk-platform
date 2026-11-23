import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  PHASE_DESCRIPTION_TEXT_MAX_LENGTH,
  PHASE_LINK_MAX_LENGTH,
  PHASE_NOTES_MAX_LENGTH,
  PHASE_PRIORITIES,
  PHASE_TITLE_MAX_LENGTH,
  type PhaseTeamOptions,
  type StaffPhase,
  type StaffProject,
} from "@cpsdesk/contracts";
import { Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { formatList } from "@/shared/lib/lists";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";
import { today } from "../calendar/calendar-grid";
import { DeletePhaseDialog } from "../delete-phase-dialog";
import { ImagePicker, type ImageChange } from "../image-picker";
import { VisibilityBadge } from "../project-labels";
import type { PhaseFileKind } from "../projects-api";
import { PROJECTS } from "../projects-queries";
import { FilesField, noFileChanges, type FileChanges } from "./files-field";
import { emptyPhase, phaseForm, phaseValuesOf, type PhaseFormValues } from "./phase-form-schema";
import { saveLabelOf, visibilityOf } from "./phase-schedule";
import { SchedulingCard } from "./scheduling-card";
import { savePhase } from "./save-phase";
import { RichTextEditor } from "./rich-text-editor";
import { TeammatesField } from "./teammates-field";

interface PhaseFormProps {
  project: StaffProject;
  people: PhaseTeamOptions["people"];
  phase?: StaffPhase;
}

/** Add or edit a phase, as the original project-task-form.html: details left, media and timing right. */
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
  const visibility = visibilityOf(date || null, publishNow, today());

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

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => save.mutate(values))}
      className="grid gap-5.5 wide:grid-cols-[minmax(0,1fr)_21rem]"
    >
      <div className="grid content-start gap-5.5">
        <Section id="phase-details" title={t("projects.phaseForm.details")}>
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
        </Section>
        <Section
          id="phase-team"
          title={t("projects.phaseForm.teammates")}
          hint={t("projects.phaseForm.teammatesHint")}
        >
          <Controller
            control={form.control}
            name="teammates"
            render={({ field: teammates }) => (
              <TeammatesField
                people={people}
                value={teammates.value}
                onChange={teammates.onChange}
                phase={phase}
              />
            )}
          />
        </Section>
        <Section id="phase-plan" title={t("projects.phaseForm.plan")}>
          <div className="grid gap-4.5 tablet:grid-cols-2">
            <Controller
              control={form.control}
              name="priority"
              render={({ field: priority }) => (
                <FormField label={t("projects.phaseForm.priority")}>
                  {({ id }) => (
                    <Select value={priority.value} onValueChange={priority.onChange}>
                      <SelectTrigger id={id}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PHASE_PRIORITIES.map((value) => (
                          <SelectItem key={value} value={value}>
                            {t(`projects.priority.${value}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </FormField>
              )}
            />
            <Controller
              control={form.control}
              name="dueDate"
              render={({ field: dueDate }) => (
                <FormField label={t("projects.phaseForm.dueDate")}>
                  {({ id }) => (
                    <DatePicker
                      id={id}
                      value={dueDate.value}
                      onChange={dueDate.onChange}
                      placeholder={t("projects.form.pickDate")}
                      clearLabel={t("projects.form.clearDate")}
                    />
                  )}
                </FormField>
              )}
            />
          </div>
          <FormField
            label={t("projects.phaseForm.notes")}
            error={errorOf("notes")}
            hint={t("projects.phaseForm.notesHint")}
          >
            {({ id, describedBy, isInvalid }) => (
              <Textarea
                id={id}
                dir="auto"
                rows={5}
                maxLength={PHASE_NOTES_MAX_LENGTH}
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...field("notes")}
              />
            )}
          </FormField>
        </Section>
        <Section id="phase-team-files" title={t("projects.phaseForm.teamFiles")}>
          <FilesField
            title={t("projects.phaseForm.teamFiles")}
            hint={t("projects.files.documentHint")}
            accepts="documents"
            existing={phase?.teamFiles ?? []}
            changes={files.team}
            onChange={setFilesOf("team")}
            disabled={save.isPending}
          />
        </Section>
        <Section id="phase-gallery" title={t("projects.phaseForm.gallery")}>
          <FilesField
            title={t("projects.phaseForm.gallery")}
            hint={t("projects.files.imageHint")}
            accepts="images"
            existing={phase?.gallery ?? []}
            changes={files.gallery}
            onChange={setFilesOf("gallery")}
            disabled={save.isPending}
          />
        </Section>
      </div>
      <div className="grid content-start gap-5.5">
        <Section
          id="phase-media"
          title={t("projects.phaseForm.media")}
          aside={<VisibilityBadge visibility={visibility} />}
        >
          <ImagePicker
            label={t("projects.phaseForm.cover")}
            currentUrl={phase?.cover?.url ?? null}
            change={cover}
            onChange={setCover}
            disabled={save.isPending}
          />
        </Section>
        <Section
          id="phase-client-files"
          title={t("projects.phaseForm.clientFiles")}
          hint={t("projects.phaseForm.clientFilesHint")}
        >
          <FilesField
            title={t("projects.phaseForm.clientFiles")}
            hint={t("projects.files.documentHint")}
            accepts="documents"
            existing={phase?.clientFiles ?? []}
            changes={files.client}
            onChange={setFilesOf("client")}
            disabled={save.isPending}
          />
        </Section>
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
        <Button type="submit" disabled={save.isPending} aria-busy={save.isPending}>
          {t(saveLabelOf(Boolean(phase), visibility))}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={save.isPending}
          onClick={() =>
            phase
              ? navigate({
                  to: "/projects/$id/phases/$phaseId",
                  params: { id: project.id, phaseId: phase.id },
                })
              : projectPage()
          }
        >
          {t("projects.phaseForm.discard")}
        </Button>
        {phase?.can.delete && (
          <Button
            type="button"
            variant="ghost"
            className="text-danger"
            onClick={() => setDeleting(true)}
          >
            <Trash2 aria-hidden />
            {t("projects.phases.delete")}
          </Button>
        )}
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

interface SectionProps {
  id: string;
  title: string;
  hint?: string;
  aside?: ReactNode;
  children: ReactNode;
}

function Section({ id, title, hint, aside, children }: SectionProps) {
  return (
    <Card aria-labelledby={id}>
      <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-4.5 tablet:px-6">
        <div>
          <h2 id={id} className="text-[17px] font-bold">
            {title}
          </h2>
          {hint && <p className="mt-1 text-[13px] text-ink-muted">{hint}</p>}
        </div>
        {aside}
      </div>
      <div className="grid gap-4.5 px-4 py-5 tablet:px-6">{children}</div>
    </Card>
  );
}
