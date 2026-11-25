import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { refreshForms } from "../forms-queries";

interface FormActionOptions<V> {
  run: (input: V) => Promise<unknown>;
  /** What to say once it is done, and whether something was taken away. */
  done: string;
  kind?: "success" | "warning";
  onDone: () => void;
}

/**
 * A decision on a form. When someone else changed the form first, the page
 * says so and loads it again, and nothing is decided.
 */
export function useFormAction<V = void>({
  run,
  done,
  kind = "success",
  onDone,
}: FormActionOptions<V>) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: async () => {
      toast[kind](done);
      onDone();
      await refreshForms(queryClient);
    },
    onError: async (error) => {
      toast.error(
        errorMessage(error, t, { 404: "forms.errors.gone", 409: "forms.errors.changed" }),
      );
      if (error instanceof ApiRequestError && [404, 409].includes(error.status)) {
        await refreshForms(queryClient);
      }
    },
  });
}
