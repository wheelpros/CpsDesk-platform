import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { formatList } from "@/shared/lib/lists";
import { toast } from "@/shared/ui/sonner";
import { saveWork, type WorkSaved } from "./model/save-work";

type SaveRequest = Omit<Parameters<typeof saveWork>[0], "saveKey"> & { title: string };

interface SaveWorkOptions {
  queryKey: QueryKey;
  /** Called once saved, before its page opens. */
  onSaved: () => void;
  open: (id: string) => Promise<void>;
}

/** Saves a post or phase, says how it went, then opens its page. */
export function useSaveWork({ queryKey, onSaved, open }: SaveWorkOptions) {
  const announce = useAnnounce();
  const queryClient = useQueryClient();
  const [saveKey] = useState(() => crypto.randomUUID());
  return useMutation({
    mutationFn: ({ title: _title, ...request }: SaveRequest) => saveWork({ ...request, saveKey }),
    onSuccess: async (saved, { title }) => {
      announce(saved, title);
      onSaved();
      await queryClient.invalidateQueries({ queryKey });
      await open(saved.id);
    },
  });
}

function useAnnounce() {
  const { t, i18n } = useTranslation();
  return (saved: WorkSaved, title: string) => {
    const { failedFiles, isHeldBack, askedApproval, isOwnPartLeft } = saved;
    if (failedFiles.length) {
      const names = formatList(failedFiles.map(isolate), i18n.language);
      toast.error(t(isHeldBack ? "workForm.heldBack" : "workForm.filesFailed", { names }));
    } else if (isHeldBack) {
      toast.error(t("workForm.publishFailed"));
    }
    if (askedApproval === false) toast.error(t("approvals.askFailed"));
    if (isOwnPartLeft) toast.error(t("workForm.ownPartFailed"));
    if (failedFiles.length || isHeldBack || askedApproval === false || isOwnPartLeft) return;
    toast.success(
      t(askedApproval ? "approvals.savedAndAsked" : "workForm.saved", { name: isolate(title) }),
    );
  };
}
