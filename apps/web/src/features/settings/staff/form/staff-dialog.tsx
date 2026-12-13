import { zodResolver } from "@hookform/resolvers/zod";
import type { StaffMember } from "@cpsdesk/contracts";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { toast } from "@/shared/ui/sonner";
import { staffApi } from "../staff-api";
import { staffErrorMessage } from "../staff-errors";
import { StaffFields } from "./staff-fields";
import { inviteForm, staffForm, staffFormValues, type StaffForm } from "./staff-form-schema";
import { useStaffChange } from "../use-staff-change";

interface StaffDialogProps {
  /** null invites someone new. */
  person: StaffMember | null;
  onClose: () => void;
}

/** Invite someone (they get an email to set a password), or change a person's details. */
export function StaffDialog({ person, onClose }: StaffDialogProps) {
  const { t } = useTranslation();
  const form = useForm<StaffForm>({
    resolver: zodResolver(person ? staffForm : inviteForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: staffFormValues(person),
  });
  const save = useStaffChange(
    ({ email, ...fields }: StaffForm) =>
      person ? staffApi.update(person.id, fields) : staffApi.invite({ ...fields, email }),
    () => {
      const values = form.getValues();
      if (person) toast.success(t("settings.staff.saved", { name: isolate(values.name) }));
      else toast.success(t("settings.staff.invited", { email: isolate(values.email) }));
      onClose();
    },
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent closeLabel={t("shared.close")}>
        <DialogHeader>
          <DialogTitle>
            {t(person ? "settings.staff.editTitle" : "settings.staff.inviteTitle")}
          </DialogTitle>
          <DialogDescription>
            {t(person ? "settings.staff.editDescription" : "settings.staff.inviteDescription")}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="grid gap-4"
          onSubmit={form.handleSubmit((values) => save.mutate(values))}
        >
          <StaffFields form={form} person={person} />
          {save.isError && (
            <p role="alert" className="text-[13px] text-danger">
              {staffErrorMessage(save.error, t)}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={onClose}>
              {t("shared.cancel")}
            </Button>
            <Button type="submit" disabled={save.isPending} aria-busy={save.isPending}>
              {t(person ? "settings.staff.save" : "settings.staff.send")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
