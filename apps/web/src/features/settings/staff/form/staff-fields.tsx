import type { StaffMember } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { staffOptionsQuery } from "../staff-api";
import { RetryNotice } from "../retry-notice";
import { RoleField } from "./role-field";
import type { StaffForm } from "./staff-form-schema";
import { StaffPicker } from "./staff-picker";

interface StaffFieldsProps {
  form: UseFormReturn<StaffForm>;
  /** null while inviting someone new. */
  person: StaffMember | null;
  /** What a newly picked role would do, right under the role. */
  roleChange?: ReactNode;
}

export function StaffFields({ form, person, roleChange }: StaffFieldsProps) {
  const { t } = useTranslation();
  const options = useQuery(staffOptionsQuery);
  const { errors } = form.formState;
  const errorOf = (name: "name" | "email") => errors[name] && t(errors[name].message!);
  const departments = options.data?.departments ?? [];
  const managers = (options.data?.people ?? []).filter((option) => option.id !== person?.id);

  return (
    <>
      <FormField label={t("settings.staff.form.name")} error={errorOf("name")}>
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            dir="auto"
            autoComplete="off"
            aria-required
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...form.register("name", { onChange: () => form.clearErrors("name") })}
          />
        )}
      </FormField>
      {!person && (
        <FormField
          label={t("settings.staff.form.email")}
          error={errorOf("email")}
          help={t("settings.staff.form.emailHint")}
        >
          {({ id, describedBy, placeholder, isInvalid }) => (
            <Input
              id={id}
              type="email"
              dir="ltr"
              autoComplete="off"
              aria-required
              placeholder={placeholder}
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...form.register("email", { onChange: () => form.clearErrors("email") })}
            />
          )}
        </FormField>
      )}
      <RoleField form={form} person={person} />
      {roleChange}
      {options.isError && (
        <RetryNotice message={t("settings.staff.form.optionsFailed")} query={options} />
      )}
      <Controller
        control={form.control}
        name="departmentId"
        render={({ field }) => (
          <StaffPicker
            label={t("settings.staff.form.department")}
            noneLabel={t("settings.staff.form.noDepartment")}
            search={t("settings.staff.form.searchDepartments")}
            empty={t("settings.staff.form.noDepartments")}
            choices={departments}
            // An archived department stays shown on the person who is still in it.
            current={person?.department ?? null}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
      <Controller
        control={form.control}
        name="reportsToId"
        render={({ field }) => (
          <StaffPicker
            label={t("settings.staff.form.reportsTo")}
            hint={t("settings.staff.form.reportsToHint")}
            noneLabel={t("settings.staff.form.noManager")}
            search={t("settings.staff.form.searchPeople")}
            empty={t("settings.staff.form.noPeople")}
            choices={managers.map((option) => ({ ...option, hint: t(`roles.${option.role}`) }))}
            current={person?.reportsTo ?? null}
            value={field.value}
            onChange={field.onChange}
            people
          />
        )}
      />
    </>
  );
}
