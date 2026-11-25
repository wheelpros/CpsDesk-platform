import type { FormDetail } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { formsApi } from "../forms-api";
import { refreshForms } from "../forms-queries";
import { toInput, type FormDraft } from "./draft/draft";

interface SendFormOptions {
  draft: FormDraft;
  /** The version the edit started from. */
  version: number | null;
  editing?: FormDetail;
  /** Called once sent, before leaving the page. */
  release: () => void;
}

export function useSendForm({ draft, version, editing, release }: SendFormOptions) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => {
      const input = { ...toInput(draft), clientId: draft.clientId! };
      if (!editing || version === null) return formsApi.create(input);
      return formsApi.update(editing.id, { ...input, version });
    },
    onSuccess: async (form) => {
      release();
      toast.success(
        t(form.status === "with_client" ? "forms.toast.sent" : "forms.toast.sentForReview"),
      );
      await navigate({ to: "/forms" });
      await refreshForms(queryClient);
    },
    onError: (error) =>
      toast.error(
        errorMessage(error, t, {
          403: "forms.errors.notAllowed",
          404: "forms.errors.gone",
          409: "forms.errors.editClash",
        }),
      ),
  });
}
