import { zodResolver } from "@hookform/resolvers/zod";
import type { StaffMember, UpdateStaff } from "@cpsdesk/contracts";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { toast } from "@/shared/ui/sonner";
import { staffApi } from "../staff-api";
import { staffErrorMessage } from "../staff-errors";
import { useStaffChange } from "../use-staff-change";
import { RoleChangePanel } from "./role-change/role-change-panel";
import { useRoleChange } from "./role-change/use-role-change";
import { StaffFields } from "./staff-fields";
import { StaffFormDialog } from "./staff-form-dialog";
import { staffForm, staffFormValues, type StaffForm } from "./staff-form-schema";

interface EditStaffDialogProps {
  person: StaffMember;
  onClose: () => void;
}

/** Changes a person's details, showing what a new role does before it is saved. */
export function EditStaffDialog({ person: latest, onClose }: EditStaffDialogProps) {
  const { t } = useTranslation();
  // The list refreshes behind the window; saving must still name the version this form shows.
  const [person] = useState(latest);
  const form = useForm<StaffForm>({
    resolver: zodResolver(staffForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: staffFormValues(person),
  });
  const role = useWatch({ control: form.control, name: "role" });
  const roleChange = useRoleChange(person, role);
  const save = useStaffChange(
    (input: UpdateStaff) => staffApi.update(person.id, input),
    () => {
      toast.success(t("settings.staff.saved", { name: isolate(form.getValues("name").trim()) }));
      onClose();
    },
  );
  const submit = form.handleSubmit(({ email: _, ...fields }) => {
    if (!roleChange.isSettled()) return;
    save.mutate(
      { ...fields, version: person.version, ...roleChange.answers },
      { onError: roleChange.refreshAfter },
    );
  });
  return (
    <StaffFormDialog
      title={t("settings.staff.editTitle")}
      description={t("settings.staff.editDescription")}
      submitLabel={t("settings.staff.save")}
      changed={form.formState.isDirty}
      pending={save.isPending}
      waiting={roleChange.loading}
      error={save.isError && staffErrorMessage(save.error, t)}
      onSubmit={submit}
      onClose={onClose}
    >
      <StaffFields
        form={form}
        person={person}
        roleChange={roleChange.active && <RoleChangePanel person={person} change={roleChange} />}
      />
    </StaffFormDialog>
  );
}
