import type { HelpQuestion } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { helpQuestionsApi, helpQuestionsQuery } from "./help-questions-api";

export function RemoveQuestionButton({ question }: { question: HelpQuestion }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const remove = useMutation({
    mutationFn: () => helpQuestionsApi.remove(question.id),
    onSuccess: () => {
      toast.warning(t("helpCenter.write.removed"));
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: helpQuestionsQuery.queryKey });
    },
  });
  const named = { question: isolate(question.question) };
  const label = t("helpCenter.write.remove", named);
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        aria-label={label}
        title={label}
      >
        <Trash2 aria-hidden />
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) remove.reset();
        }}
        title={t("helpCenter.write.removeTitle")}
        description={t("helpCenter.write.removeBody", named)}
        confirmLabel={t("helpCenter.write.removeConfirm")}
        cancelLabel={t("shared.cancel")}
        variant="danger"
        pending={remove.isPending}
        onConfirm={() => remove.mutate()}
      >
        {remove.isError && <FormAlert variant="inline">{errorMessage(remove.error, t)}</FormAlert>}
      </ConfirmDialog>
    </>
  );
}
