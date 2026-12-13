import {
  ASSIGNABLE_STAFF_ROLES,
  type AssignableStaffRole,
  type StaffMember,
} from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { staffOptionsQuery } from "../staff-api";
import type { StaffForm } from "./staff-form-schema";
import { StaffPicker } from "./staff-picker";

interface StaffFieldsProps {
  form: UseFormReturn<StaffForm>;
  person: StaffMember | null;
}

export function StaffFields({ form, person }: StaffFieldsProps) {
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
          hint={t("settings.staff.form.emailHint")}
        >
          {({ id, describedBy, isInvalid }) => (
            <Input
              id={id}
              type="email"
              dir="ltr"
              autoComplete="off"
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...form.register("email", { onChange: () => form.clearErrors("email") })}
            />
          )}
        </FormField>
      )}
      <FormField
        label={t("settings.staff.form.role")}
        hint={person && !person.can.role ? t("settings.staff.form.ownRole") : undefined}
      >
        {({ id, describedBy }) => (
          <Controller
            control={form.control}
            name="role"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(value) => field.onChange(value as AssignableStaffRole)}
                disabled={Boolean(person && !person.can.role)}
              >
                <SelectTrigger id={id} aria-describedby={describedBy}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ASSIGNABLE_STAFF_ROLES.map((role) => (
                    <SelectItem key={role} value={role}>
                      {t(`roles.${role}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        )}
      </FormField>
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
            noneLabel={t("settings.staff.form.noManager")}
            search={t("settings.staff.form.searchPeople")}
            empty={t("settings.staff.form.noPeople")}
            choices={managers.map((option) => ({ ...option, hint: t(`roles.${option.role}`) }))}
            current={person?.reportsTo ?? null}
            value={field.value}
            onChange={field.onChange}
            disabled={Boolean(person && !person.can.manager)}
            people
          />
        )}
      />
    </>
  );
}
