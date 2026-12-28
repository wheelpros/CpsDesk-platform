import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { useDeskRefresh } from "../common/use-desk-refresh";

/** Any change to a request. The lists and the navbar's badge catch up behind it. */
export function useRequestChange<T, R>(
  change: (input: T) => Promise<R>,
  onDone: (result: R) => void,
) {
  const { t } = useTranslation();
  const refresh = useDeskRefresh();
  return useMutation({
    mutationFn: change,
    onSuccess: onDone,
    onError: (error) => toast.error(errorMessage(error, t, { 404: "sales.requests.gone" })),
    onSettled: () => void refresh(),
  });
}
