import {
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_TITLE_MAX_LENGTH,
  type ProjectFormOptions,
  type StaffProject,
} from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Combobox } from "@/shared/ui/combobox";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import type { ProjectFormValues } from "./project-form-schema";
import { withCurrent } from "./with-current";

interface ProjectBasicsFieldsProps {
  form: UseFormReturn<ProjectFormValues>;
  options: ProjectFormOptions;
  project?: StaffProject;
}

/** Whose project it is, what it's called and when it runs. */
export function ProjectBasicsFields({ form, options, project }: ProjectBasicsFieldsProps) {
  const { t } = useTranslation();
  const { errors } = form.formState;
  const errorOf = (name: keyof ProjectFormValues) => errors[name] && t(errors[name].message!);
  const field = (name: "title" | "description") =>
    form.register(name, { onChange: () => form.clearErrors(name) });

  const clients = withCurrent(options.clients, project?.client);

  return (
    <>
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
    </>
  );
}
