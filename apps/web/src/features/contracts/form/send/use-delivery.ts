import type { ContractDetail } from "@cpsdesk/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { isolate } from "@/shared/lib/bidi";
import { toast } from "@/shared/ui/sonner";
import { contractsApi } from "../../data/contracts-api";
import {
  contractQuery,
  contractSignersQuery,
  useRefreshContracts,
} from "../../data/contracts-queries";
import type { ContractDraftState } from "../draft/use-contract-draft";
import { deliveryOf, signersFor, type Delivery } from "./delivery";

/** How the contract goes out, and sending it once everything typed is saved. */
export function useDelivery(contract: ContractDetail, work: ContractDraftState) {
  const { t } = useTranslation();
  const { id: senderId } = useSignedInUser();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const refresh = useRefreshContracts();
  const signers = useQuery(contractSignersQuery(contract.id));
  const [delivery, setDelivery] = useState<Delivery>(() => deliveryOf(contract));
  const chosen = signers.data && signersFor(delivery, signers.data, senderId);
  const jobTitleField = useRef<HTMLInputElement>(null);
  const [isChecked, setChecked] = useState(false);
  /** The sender's position, or null when a colleague signs later. */
  const jobTitle =
    chosen?.staff?.id === senderId ? (delivery.jobTitle ?? chosen.staff.jobTitle ?? "") : null;
  const lacksJobTitle = jobTitle !== null && !jobTitle.trim();

  const sending = useMutation({
    mutationFn: async ({ staff, client }: { staff: string; client: string }) => {
      const version = await work.settle();
      return contractsApi.send(contract.id, {
        version,
        staffSignerId: staff,
        clientSignerId: client,
        message: delivery.message.trim() || null,
        reminderDays: delivery.reminderDays,
        jobTitle: jobTitle ?? "",
      });
    },
    onSuccess: async (sent) => {
      work.close();
      toast.success(t("contracts.toast.sent", { client: isolate(sent.client.name) }));
      await navigate({ to: "/documents/contracts/$id", params: { id: sent.id } });
      // Only once the form is left: a sent contract can't be edited, which the form's page says.
      queryClient.setQueryData(contractQuery(sent.id).queryKey, sent);
      await refresh();
    },
  });

  const staff = chosen?.staff?.id;
  const client = chosen?.client?.id;

  function send() {
    if (!staff || !client) return;
    setChecked(true);
    if (lacksJobTitle) jobTitleField.current?.focus();
    else sending.mutate({ staff, client });
  }

  return {
    delivery,
    change: (change: Partial<Delivery>) => setDelivery((current) => ({ ...current, ...change })),
    senderId,
    signers,
    /** Nobody at the client can sign until someone there has an account. */
    canSend: Boolean(staff && client),
    send,
    jobTitle,
    jobTitleField,
    isJobTitleMissing: isChecked && lacksJobTitle,
    isSending: sending.isPending,
    error: sending.error,
  };
}
export type DeliveryState = ReturnType<typeof useDelivery>;
