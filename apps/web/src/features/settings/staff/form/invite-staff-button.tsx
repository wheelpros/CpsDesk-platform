import { UserPlus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { InviteStaffDialog } from "./invite-staff-dialog";

export function InviteStaffButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <UserPlus aria-hidden />
        {t("settings.staff.invite")}
      </Button>
      {open && <InviteStaffDialog onClose={() => setOpen(false)} />}
    </>
  );
}
