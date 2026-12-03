import type { ContentFileKind, StaffPost } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { formatList } from "@/shared/lib/lists";
import type { FileChanges } from "@/shared/ui/files/files-field";
import { toast } from "@/shared/ui/sonner";
import { CONTENT } from "../content-queries";
import type { PostFormValues, SaveIntent } from "./model/post-form-schema";
import { savePost, type PostSaved } from "./model/save-post";

interface SavePostOptions {
  post?: StaffPost;
  files: Record<ContentFileKind, FileChanges>;
}

/** Saves the post, says how it went, then opens it in the list. */
export function useSavePost({ post, files }: SavePostOptions) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  function announce(saved: PostSaved, title: string) {
    if (saved.failedFiles.length) {
      toast.error(
        t("content.form.filesFailed", {
          names: formatList(saved.failedFiles.map(isolate), i18n.language),
        }),
      );
    }
    if (saved.askedApproval === false) toast.error(t("content.form.approvalFailed"));
    if (!saved.failedFiles.length && saved.askedApproval !== false) {
      const key = saved.askedApproval ? "content.form.savedAndAsked" : "content.form.saved";
      toast.success(t(key, { name: isolate(title) }));
    }
  }

  return useMutation({
    mutationFn: ({ values, intent }: { values: PostFormValues; intent: SaveIntent }) =>
      savePost({ post, idempotencyKey, values, intent, files }),
    onSuccess: async (saved, { values }) => {
      announce(saved, values.title);
      await queryClient.invalidateQueries({ queryKey: CONTENT });
      await navigate({ to: "/content", search: { open: saved.id } });
    },
  });
}
