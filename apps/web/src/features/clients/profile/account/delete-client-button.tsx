import { useNavigate } from "@tanstack/react-router";
import { isolate } from "@/shared/lib/bidi";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ClientProfile } from "@cpsdesk/contracts";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { toast } from "@/shared/ui/sonner";
import { clientsApi } from "../../clients-api";
import { useClientMutation } from "../use-client-mutation";

/**
 * Permanent, for privacy requests: typed DELETE, and the owner's email the
 * page shows goes with it, so a page left open can't delete the wrong company.
 */
export function DeleteClientButton({ client }: { client: ClientProfile }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const remove = useClientMutation(
    () => clientsApi.delete(client.id, client.owner?.email ?? null),
    async () => {
      toast.warning(t("clientProfile.delete.done", { company: isolate(client.name) }));
      setOpen(false);
      await navigate({ to: "/clients", replace: true });
    },
  );

  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        <Trash2 aria-hidden />
        {t("clientProfile.delete.open")}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) remove.reset();
        }}
        title={t("clientProfile.delete.title")}
        description={t("clientProfile.delete.body", { company: isolate(client.name) })}
        word="DELETE"
        wordLabel={t("shared.typeToConfirm", { word: "DELETE" })}
        confirmLabel={t("clientProfile.delete.confirm")}
        cancelLabel={t("shared.cancel")}
        pending={remove.isPending}
        onConfirm={() => remove.mutate(undefined)}
      >
        {remove.isError && (
          <p role="alert" className="text-[13px] text-danger">
            {errorMessage(remove.error, t, { 409: "clientProfile.delete.changed" })}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
