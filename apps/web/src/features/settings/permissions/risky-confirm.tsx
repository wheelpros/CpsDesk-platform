import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { permissionLabel } from "./permission-groups";

interface RiskyConfirmProps {
  grants: readonly { permission: string; who?: string }[];
  pending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Before saving grants that widen what someone sees, or let them erase or move records. */
export function RiskyConfirm({ grants, pending, onConfirm, onCancel }: RiskyConfirmProps) {
  const { t } = useTranslation();
  return (
    <ConfirmDialog
      open={grants.length > 0}
      onOpenChange={(open) => !open && onCancel()}
      title={t("settings.permissions.riskyTitle")}
      description={t("settings.permissions.riskyBody")}
      confirmLabel={t("settings.permissions.riskyConfirm")}
      cancelLabel={t("shared.cancel")}
      pending={pending}
      onConfirm={onConfirm}
    >
      <ul className="grid gap-1 ps-5 text-[13px] list-disc">
        {grants.map((grant) => (
          <li key={`${grant.who ?? ""}${grant.permission}`}>
            {t(permissionLabel(grant.permission))}
            {grant.who && <span className="text-ink-muted"> · {grant.who}</span>}
          </li>
        ))}
      </ul>
    </ConfirmDialog>
  );
}
