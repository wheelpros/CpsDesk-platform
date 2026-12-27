import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { shellCountsQuery } from "@/app/shell/shell-queries";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { REQUESTS_KEY } from "./requests-api";

/** Any change to a request: the list, its counts and the navbar's badge catch up behind it. */
export function useRequestChange<T, R>(
  change: (input: T) => Promise<R>,
  onDone: (result: R) => void,
) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: onDone,
    onError: (error) => toast.error(errorMessage(error, t, { 404: "sales.requests.gone" })),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: REQUESTS_KEY });
      void queryClient.invalidateQueries({ queryKey: shellCountsQuery.queryKey });
    },
  });
}
