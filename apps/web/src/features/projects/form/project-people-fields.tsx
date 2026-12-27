import type { ProjectFormOptions, StaffProject } from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Combobox } from "@/shared/ui/combobox";
import { FormField } from "@/shared/ui/form-field";
import { MultiCombobox } from "@/shared/ui/multi-combobox";
import type { ProjectFormValues } from "./project-form-schema";
import { withCurrent } from "./with-current";

const NO_MANAGER = "none";

interface ProjectPeopleFieldsProps {
  form: UseFormReturn<ProjectFormValues>;
  options: ProjectFormOptions;
  project?: StaffProject;
}

/** Who manages the project and who is on it. */
export function ProjectPeopleFields({ form, options, project }: ProjectPeopleFieldsProps) {
  const { t } = useTranslation();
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
    <>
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
                  managers.find((m) => m.id === manager.value)?.name ?? t("projects.form.noManager")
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
          <FormField label={t("projects.form.members")} help={t("projects.form.membersHint")}>
            {({ id, describedBy, placeholder }) => (
              <MultiCombobox
                id={id}
                label={t("projects.form.members")}
                placeholder={placeholder!}
                describedBy={describedBy}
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
    </>
  );
}
