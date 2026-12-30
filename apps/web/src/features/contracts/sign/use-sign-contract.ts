import type { SignContract } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "@/shared/ui/sonner";
import { contractsApi, myContractsApi } from "../data/contracts-api";
import { useRefreshContracts } from "../data/contracts-queries";

/** The typed name and position, which stand as the signature. */
export type Signature = Pick<SignContract, "fullName" | "jobTitle">;

interface SignOptions {
  side: "staff" | "client";
  contract: { id: string; version: number };
  onSigned?: () => void;
}

/** Signs the version on screen. A newer one is refused, so nobody signs what they haven't read. */
export function useSignContract({ side, contract, onSigned }: SignOptions) {
  const { t } = useTranslation();
  const refresh = useRefreshContracts();
  const { id, version } = contract;
  return useMutation({
    mutationFn: async (signature: Signature) => {
      const input = { ...signature, version, agreed: true } as const;
      await (side === "staff" ? contractsApi.sign(id, input) : myContractsApi.sign(id, input));
    },
    onSuccess: async () => {
      toast.success(t("contracts.toast.signed"));
      onSigned?.();
      await refresh();
    },
  });
}
