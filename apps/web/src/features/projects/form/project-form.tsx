import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_STATUSES,
  PROJECT_TITLE_MAX_LENGTH,
  type ProjectFormOptions,
  type StaffProject,
} from "@cpsdesk/contracts";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useAgencyToday } from "@/app/agency-context";
import { ApiRequestError } from "@/shared/lib/api";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Combobox } from "@/shared/ui/combobox";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { MultiCombobox } from "@/shared/ui/multi-combobox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Slider } from "@/shared/ui/slider";
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";
import { ImagePicker, type ImageChange } from "../image-picker";
import { projectsApi } from "../projects-api";
import { PROJECTS } from "../projects-queries";
import { emptyProject, projectForm, valuesOf, type ProjectFormValues } from "./project-form-schema";

interface ProjectFormProps {
  options: ProjectFormOptions;
  /** The project being edited; none for a new one. */
  project?: StaffProject;
}

const NO_MANAGER = "none";

/** Create or edit a project, as the original project-form.html. */
export function ProjectForm({ options, project }: ProjectFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const today = useAgencyToday();
  // One key per open form: a retry after a lost answer finds the first project (D-06).
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [image, setImage] = useState<ImageChange>(null);
  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: project ? valuesOf(project) : emptyProject(today),
  });

  const save = useMutation({
    mutationFn: async (values: ProjectFormValues) => {
      const id = project
        ? (await projectsApi.update(project.id, { ...values, version: project.version })).id
        : (await projectsApi.create({ ...values, idempotencyKey })).id;
      if (image && "file" in image) await projectsApi.setImage(id, image.file);
      if (image && "remove" in image) await projectsApi.removeImage(id);
      return id;
    },
    onSuccess: async (id, values) => {
      toast.success(
        t(project ? "projects.form.saved" : "projects.form.created", {
          name: isolate(values.title),
        }),
      );
      await queryClient.invalidateQueries({ queryKey: PROJECTS });
      await navigate({ to: "/projects/$id", params: { id } });
    },
  });

  const { errors } = form.formState;
  const errorOf = (name: keyof ProjectFormValues) => errors[name] && t(errors[name].message!);
  const field = (name: "title" | "description") =>
    form.register(name, { onChange: () => form.clearErrors(name) });

  const clients = withCurrent(options.clients, project?.client);
  const managers = withCurrent(options.managers, project?.manager ?? undefined);
  const members = options.members.map((m) => ({
    value: m.id,
    label: m.name,
    description: t(`roles.${m.role}`),
  }));
  for (const member of project?.members ?? []) {
    if (!members.some((m) => m.value === member.id)) {
      members.push({
        value: member.id,
        label: member.name,
        description: t(`roles.${member.role}`),
      });
    }
  }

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
          <Controller
            control={form.control}
            name="clientId"
            render={({ field: client }) => (
              <FormField
                label={t("projects.form.client")}
                error={errorOf("clientId")}
                hint={project?.clientLocked ? t("projects.form.clientLocked") : undefined}
              >
                {({ id }) => (
                  <Combobox
                    id={id}
                    label={t("projects.form.client")}
                    placeholder={
                      clients.find((c) => c.id === client.value)?.name ??
                      t("projects.form.chooseClient")
                    }
                    searchPlaceholder={t("projects.searchClients")}
                    emptyText={t("projects.noClients")}
                    options={clients.map((c) => ({ value: c.id, label: c.name }))}
                    onSelect={(option) => {
                      client.onChange(option.value);
                      form.clearErrors("clientId");
                    }}
                    disabled={project?.clientLocked}
                    className={client.value ? "text-ink" : undefined}
                  />
                )}
              </FormField>
            )}
          />
          <FormField label={t("projects.form.title")} error={errorOf("title")}>
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                dir="auto"
                maxLength={PROJECT_TITLE_MAX_LENGTH}
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...field("title")}
              />
            )}
          </FormField>
          <div className="tablet:col-span-2">
            <FormField label={t("projects.form.description")} error={errorOf("description")}>
              {({ id, describedBy, isInvalid }) => (
                <Textarea
                  id={id}
                  dir="auto"
                  rows={4}
                  maxLength={PROJECT_DESCRIPTION_MAX_LENGTH}
                  aria-describedby={describedBy}
                  aria-invalid={isInvalid || undefined}
                  {...field("description")}
                />
              )}
            </FormField>
          </div>
          <Controller
            control={form.control}
            name="startDate"
            render={({ field: date }) => (
              <FormField label={t("projects.form.start")} error={errorOf("startDate")}>
                {({ id, describedBy, isInvalid }) => (
                  <DatePicker
                    id={id}
                    value={date.value}
                    onChange={(value) => {
                      date.onChange(value);
                      form.clearErrors("startDate");
                    }}
                    placeholder={t("projects.form.pickDate")}
                    describedBy={describedBy}
                    invalid={isInvalid}
                    max={form.watch("endDate") || undefined}
                  />
                )}
              </FormField>
            )}
          />
          <Controller
            control={form.control}
            name="endDate"
            render={({ field: date }) => (
              <FormField label={t("projects.form.end")} error={errorOf("endDate")}>
                {({ id, describedBy, isInvalid }) => (
                  <DatePicker
                    id={id}
                    value={date.value}
                    onChange={(value) => {
                      date.onChange(value);
                      form.clearErrors("endDate");
                    }}
                    placeholder={t("projects.form.pickDate")}
                    describedBy={describedBy}
                    invalid={isInvalid}
                    min={form.watch("startDate") || undefined}
                  />
                )}
              </FormField>
            )}
          />
          <Controller
            control={form.control}
            name="status"
            render={({ field: status }) => (
              <FormField label={t("projects.form.status")}>
                {({ id }) => (
                  <Select value={status.value} onValueChange={status.onChange}>
                    <SelectTrigger id={id}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PROJECT_STATUSES.map((value) => (
                        <SelectItem key={value} value={value}>
                          {t(`projects.status.${value}`)}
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
            name="progress"
            render={({ field: progress }) => (
              <FormField
                label={t("projects.form.progress", { value: progress.value })}
                hint={t("projects.form.progressHint")}
              >
                {({ describedBy }) => (
                  <div className="flex h-10 items-center" aria-describedby={describedBy}>
                    <Slider
                      min={0}
                      max={100}
                      step={5}
                      value={[progress.value]}
                      onValueChange={([value]) => progress.onChange(value ?? 0)}
                      thumbLabel={t("projects.form.progressLabel")}
                    />
                  </div>
                )}
              </FormField>
            )}
          />
          <Controller
            control={form.control}
            name="managerId"
            render={({ field: manager }) => (
              <FormField
                label={t("projects.form.manager")}
                hint={project?.managerLostRole ? t("projects.form.managerLostRole") : undefined}
              >
                {({ id }) => (
                  <Combobox
                    id={id}
                    label={t("projects.form.manager")}
                    placeholder={
                      managers.find((m) => m.id === manager.value)?.name ??
                      t("projects.form.noManager")
                    }
                    searchPlaceholder={t("projects.form.searchPeople")}
                    emptyText={t("projects.form.noPeople")}
                    options={[
                      { value: NO_MANAGER, label: t("projects.form.noManager") },
                      ...managers.map((m) => ({ value: m.id, label: m.name })),
                    ]}
                    onSelect={(option) =>
                      manager.onChange(option.value === NO_MANAGER ? null : option.value)
                    }
                    className={manager.value ? "text-ink" : undefined}
                  />
                )}
              </FormField>
            )}
          />
          <Controller
            control={form.control}
            name="memberIds"
            render={({ field: chosen }) => (
              <FormField label={t("projects.form.members")} hint={t("projects.form.membersHint")}>
                {({ id }) => (
                  <MultiCombobox
                    id={id}
                    label={t("projects.form.members")}
                    placeholder={t("projects.form.addMembers")}
                    searchPlaceholder={t("projects.form.searchPeople")}
                    emptyText={t("projects.form.noPeople")}
                    removeLabel={(name) => t("projects.form.removeNamed", { name })}
                    options={members}
                    value={chosen.value}
                    onChange={chosen.onChange}
                  />
                )}
              </FormField>
            )}
          />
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
    </form>
  );
}

/** A saved choice stays offered even when it fell out of the list, so saving never drops it. */
function withCurrent<T extends { id: string; name: string }>(list: readonly T[], current?: T) {
  return current && !list.some((item) => item.id === current.id) ? [current, ...list] : [...list];
}

function saveError(error: unknown, t: Parameters<typeof errorMessage>[1]) {
  if (error instanceof ApiRequestError && error.status === 409) {
    return t(
      /client/i.test(error.message) ? "projects.form.clientLockedError" : "projects.form.stale",
    );
  }
  return errorMessage(error, t, { 403: "errors.noAccess", 404: "projects.form.clientGone" });
}
