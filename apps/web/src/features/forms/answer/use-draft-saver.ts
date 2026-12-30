import { useQueryClient } from "@tanstack/react-query";
import { useSaveAsTyped } from "@/shared/hooks/use-save-as-typed";
import { myFormsApi } from "../forms-api";
import { refreshForms } from "../forms-queries";
import { draftOf, type Answers } from "./answers";

/** Saves the answers shortly after each change, and at once when the person leaves. */
export function useDraftSaver(formId: string, answers: Answers) {
  const queryClient = useQueryClient();
  const { state, close } = useSaveAsTyped({
    value: draftOf(answers),
    save: (draft) => myFormsApi.saveDraft(formId, { answers: draft }),
    // The list shows how far each form has got.
    onLeft: () => refreshForms(queryClient),
  });
  return { state, close };
}
