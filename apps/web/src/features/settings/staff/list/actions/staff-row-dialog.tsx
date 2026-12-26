import type { StaffMember } from "@cpsdesk/contracts";
import { ResetTwoStepDialog } from "@/features/auth/two-step/reset-two-step-dialog";
import { EditStaffDialog } from "../../form/edit-staff-dialog";
import { STAFF_KEY } from "../../staff-api";
import { CancelInvitationDialog } from "./cancel-invitation-dialog";
import { ChangeEmailDialog } from "./change-email-dialog";
import { SetActiveDialog } from "./set-active-dialog";

export type StaffRowAction = "edit" | "email" | "active" | "reset" | "cancel";

interface StaffRowDialogProps {
  action: StaffRowAction | null;
  person: StaffMember;
  onClose: () => void;
}

/** The window behind each choice of the row's menu. */
export function StaffRowDialog({ action, person, onClose }: StaffRowDialogProps) {
  switch (action) {
    case "edit":
      return <EditStaffDialog person={person} onClose={onClose} />;
    case "email":
      return <ChangeEmailDialog person={person} onClose={onClose} />;
    case "active":
      return <SetActiveDialog person={person} onClose={onClose} />;
    case "cancel":
      return <CancelInvitationDialog person={person} onClose={onClose} />;
    case "reset":
      return <ResetTwoStepDialog person={person} refreshes={STAFF_KEY} onClose={onClose} />;
    default:
      return null;
  }
}
