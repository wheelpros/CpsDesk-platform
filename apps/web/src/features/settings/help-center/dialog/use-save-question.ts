import { MAX_HELP_QUESTIONS, type HelpQuestion, type SaveHelpQuestion } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { helpQuestionsApi, helpQuestionsQuery } from "../help-questions-api";

/** Adds the question, or saves the one being edited. */
export function useSaveQuestion(question: HelpQuestion | null, onDone: () => void) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: (input: SaveHelpQuestion) =>
      question ? helpQuestionsApi.update(question.id, input) : helpQuestionsApi.add(input),
    onSuccess: () => {
      toast.success(t(question ? "helpCenter.write.saved" : "helpCenter.write.added"));
      void queryClient.invalidateQueries({ queryKey: helpQuestionsQuery.queryKey });
      onDone();
    },
  });
  const isFull = save.error instanceof ApiRequestError && save.error.code === "help_center_full";
  const failure =
    save.isError &&
    (isFull
      ? t("helpCenter.write.full", { count: MAX_HELP_QUESTIONS })
      : errorMessage(save.error, t, { 404: "helpCenter.write.gone" }));
  return { mutate: save.mutate, isPending: save.isPending, failure };
}
