import { useMutation } from "@tanstack/react-query";
import { useDeskRefresh } from "../common/use-desk-refresh";

/** Any change refreshes the lists first, so a window never closes over a row that is about to go. */
export function useDemoChange<T, R>(change: (input: T) => Promise<R>, onDone: (result: R) => void) {
  const refresh = useDeskRefresh();
  return useMutation({
    mutationFn: change,
    onSuccess: async (result) => {
      await refresh();
      onDone(result);
    },
    // It may have ended or been removed on the demo site in the meantime.
    onError: () => void refresh(),
  });
}
