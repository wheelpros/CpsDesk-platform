import type { ContractDetail } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { contractsApi } from "../data/contracts-api";
import { useRefreshContracts } from "../data/contracts-queries";

/** Copying and renewing both make a new draft, which opens to be finished. */
export function useNewFrom() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const refresh = useRefreshContracts();
  const openDraft = (saved: "copied" | "renewed") => ({
    onSuccess: async (draft: ContractDetail) => {
      toast.success(t(`contracts.toast.${saved}`));
      await navigate({ to: "/documents/contracts/$id/edit", params: { id: draft.id } });
      await refresh();
    },
    onError: (error: Error) => toast.error(errorMessage(error, t)),
  });
  return {
    copy: useMutation({ mutationFn: contractsApi.copy, ...openDraft("copied") }),
    renew: useMutation({ mutationFn: contractsApi.renew, ...openDraft("renewed") }),
  };
}
