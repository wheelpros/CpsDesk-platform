import {
  ASSIGNABLE_STAFF_ROLES,
  type AssignableStaffRole,
  type StaffMember,
} from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import type { StaffForm } from "./staff-form-schema";

interface RoleFieldProps {
  form: UseFormReturn<StaffForm>;
  person: StaffMember | null;
}

export function RoleField({ form, person }: RoleFieldProps) {
  const { t } = useTranslation();
  const error = form.formState.errors.role;
  return (
    <FormField label={t("settings.staff.form.role")} error={error && t(error.message!)}>
      {({ id, describedBy, isInvalid }) => (
        <Controller
          control={form.control}
          name="role"
          render={({ field }) => (
            <Select
              value={field.value ?? ""}
              onValueChange={(value) => {
                field.onChange(value as AssignableStaffRole);
                form.clearErrors("role");
              }}
              disabled={Boolean(person && !person.can.role)}
            >
              <SelectTrigger
                id={id}
                ref={field.ref}
                aria-required
                aria-invalid={isInvalid || undefined}
                aria-describedby={describedBy}
              >
                <SelectValue placeholder={t("settings.staff.form.chooseRole")} />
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
  );
}
