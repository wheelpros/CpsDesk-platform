import type { StaffMember } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import {
  AtSign,
  EllipsisVertical,
  KeyRound,
  MailPlus,
  MailX,
  Pencil,
  RotateCcwKey,
  UserCheck,
  UserX,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { StaffRowDialog, type StaffRowAction } from "./staff-row-dialog";
import { useResendInvitation } from "./use-resend-invitation";

/** Only what this viewer may do to this person; nothing at all for the Director's own row. */
export function StaffRowMenu({ person }: { person: StaffMember }) {
  const { t } = useTranslation();
  const managesPermissions = useCan()("permissions.manage");
  const [action, setAction] = useState<StaffRowAction | null>(null);
  const resend = useResendInvitation(person);
  const { can, status } = person;
  const showPermissions = can.permissions && managesPermissions;
  if (!can.edit && !can.active && !can.resetTwoStep && !showPermissions) return null;

  const isWaiting = status === "invited" || status === "expired";
  const isDeactivated = status === "deactivated";
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="max-tablet:size-11"
            aria-label={t("settings.staff.actionsFor", { name: person.name })}
          >
            <EllipsisVertical aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          {can.edit && (
            <DropdownMenuItem onSelect={() => setAction("edit")}>
              <Pencil aria-hidden />
              {t("settings.staff.edit")}
            </DropdownMenuItem>
          )}
          {can.edit && !isDeactivated && (
            <DropdownMenuItem onSelect={() => setAction("email")}>
              <AtSign aria-hidden />
              {t("settings.staff.changeEmail")}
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
          {can.edit && isWaiting && (
            <DropdownMenuItem disabled={resend.pending} onSelect={resend.send}>
              <MailPlus aria-hidden />
              {t("settings.staff.resend")}
            </DropdownMenuItem>
          )}
          {can.resetTwoStep && (
            <DropdownMenuItem onSelect={() => setAction("reset")}>
              <RotateCcwKey aria-hidden />
              {t("twoStep.reset.action")}
            </DropdownMenuItem>
          )}
          {can.active && (
            <>
              <DropdownMenuSeparator />
              {isWaiting && (
                <DropdownMenuItem variant="danger" onSelect={() => setAction("cancel")}>
                  <MailX aria-hidden />
                  {t("settings.staffChanges.cancelInvitation.action")}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={() => setAction("active")}>
                {isDeactivated ? <UserCheck aria-hidden /> : <UserX aria-hidden />}
                {t(isDeactivated ? "settings.staff.reactivate" : "settings.staff.deactivate")}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <StaffRowDialog action={action} person={person} onClose={() => setAction(null)} />
    </>
  );
}
