import type { HelpQuestion } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { moved } from "../ordered-list/moved";
import { helpQuestionsApi, helpQuestionsQuery } from "./help-questions-api";

/** Moves a question one place, then says where it is now, as that may be on another page. */
export function useMoveQuestion(items: readonly HelpQuestion[], onMoved: (index: number) => void) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const reorder = useMutation({
    mutationFn: helpQuestionsApi.reorder,
    onSuccess: (next) => queryClient.setQueryData(helpQuestionsQuery.queryKey, next),
    onError: (error) => {
      toast.error(errorMessage(error, t));
      // Someone else may have added or removed a question meanwhile.
      void queryClient.invalidateQueries({ queryKey: helpQuestionsQuery.queryKey });
    },
  });
  const move = (index: number, step: -1 | 1) =>
    reorder.mutate(
      moved(items, index, step).map(({ id }) => id),
      { onSuccess: () => onMoved(index + step) },
    );
  return { move, isMoving: reorder.isPending };
}
