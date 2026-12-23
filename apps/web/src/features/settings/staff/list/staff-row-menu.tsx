import type { StaffMember } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import {
  EllipsisVertical,
  KeyRound,
  MailPlus,
  Pencil,
  RotateCcwKey,
  UserCheck,
  UserX,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ResetTwoStepDialog } from "@/features/auth/two-step/reset-two-step-dialog";
import { useCan } from "@/features/auth/use-session";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { STAFF_KEY } from "../staff-api";
import { SetActiveDialog } from "./set-active-dialog";
import { StaffDialog } from "../form/staff-dialog";
import { useResendInvitation } from "./use-resend-invitation";

/** Only what this viewer may do to this person; nothing at all for the Director's own row. */
export function StaffRowMenu({ person }: { person: StaffMember }) {
  const { t } = useTranslation();
  const managesPermissions = useCan()("permissions.manage");
  const [open, setOpen] = useState<"edit" | "active" | "reset" | null>(null);
  const resend = useResendInvitation(person);
  const { can } = person;
  const showPermissions = can.permissions && managesPermissions;
  if (!can.edit && !can.active && !can.resetTwoStep && !showPermissions) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("settings.staff.actionsFor", { name: person.name })}
          >
            <EllipsisVertical aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          {can.edit && (
            <DropdownMenuItem onSelect={() => setOpen("edit")}>
              <Pencil aria-hidden />
              {t("settings.staff.edit")}
            </DropdownMenuItem>
          )}
          {showPermissions && (
            <DropdownMenuItem asChild>
              <Link
                to="/settings/$section"
                params={{ section: "permissions" }}
                search={{ person: person.id }}
              >
                <KeyRound aria-hidden />
                {t("settings.staff.permissions")}
              </Link>
            </DropdownMenuItem>
          )}
          {can.edit && person.status === "invited" && (
            <DropdownMenuItem disabled={resend.isPending} onSelect={() => resend.mutate()}>
              <MailPlus aria-hidden />
              {t("settings.staff.resend")}
            </DropdownMenuItem>
          )}
          {can.resetTwoStep && (
            <DropdownMenuItem onSelect={() => setOpen("reset")}>
              <RotateCcwKey aria-hidden />
              {t("twoStep.reset.action")}
            </DropdownMenuItem>
          )}
          {can.active && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setOpen("active")}>
                {person.status === "deactivated" ? (
                  <UserCheck aria-hidden />
                ) : (
                  <UserX aria-hidden />
                )}
                {t(
                  person.status === "deactivated"
                    ? "settings.staff.reactivate"
                    : "settings.staff.deactivate",
                )}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {open === "edit" && <StaffDialog person={person} onClose={() => setOpen(null)} />}
      {open === "reset" && (
        <ResetTwoStepDialog person={person} refreshes={STAFF_KEY} onClose={() => setOpen(null)} />
      )}
      {open === "active" && <SetActiveDialog person={person} onClose={() => setOpen(null)} />}
    </>
  );
}
