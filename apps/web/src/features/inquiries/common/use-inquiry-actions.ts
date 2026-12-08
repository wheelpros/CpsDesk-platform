import type { InquiryDetail, InquiryStatus } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { inquiriesApi } from "../inquiries-api";
import { INQUIRIES } from "../inquiries-queries";

/** Closing, reopening and copying an inquiry, from its row or its page. */
export function useInquiryActions() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const refresh = () => queryClient.invalidateQueries({ queryKey: INQUIRIES });
  const failed = (error: unknown) => toast.error(errorMessage(error, t));

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: InquiryStatus }) =>
      inquiriesApi.setStatus(id, status),
    onSuccess: async (inquiry) => {
      if (inquiry.status === "open") toast.success(t("inquiries.reopened"));
      else toast.warning(t("inquiries.closed"));
      if (inquiry.status === "open" && !inquiry.takingAnswers) {
        toast.warning(t("inquiries.reopenedPastDate"));
      }
      await refresh();
    },
    onError: failed,
  });

  const duplicate = useMutation({
    mutationFn: (id: string) => inquiriesApi.duplicate(id),
    onSuccess: async (copy: InquiryDetail) => {
      toast.success(t("inquiries.duplicated", { name: isolate(copy.title) }));
      await refresh();
      await navigate({ to: "/inquiries/$id", params: { id: copy.id } });
    },
    onError: failed,
  });

  return {
    toggle: (inquiry: { id: string; status: InquiryStatus }) =>
      setStatus.mutate({ id: inquiry.id, status: inquiry.status === "open" ? "closed" : "open" }),
    duplicate: (id: string) => duplicate.mutate(id),
    pending: setStatus.isPending || duplicate.isPending,
  };
}
