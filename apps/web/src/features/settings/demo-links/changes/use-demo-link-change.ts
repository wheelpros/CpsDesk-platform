import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DEMO_LINKS_KEY } from "../demo-links-api";

/** Any change refreshes the list first, so a window never closes over a row that is about to go. */
export function useDemoLinkChange<T, R>(
  change: (input: T) => Promise<R>,
  onDone: (result: R) => void,
) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: DEMO_LINKS_KEY });
  return useMutation({
    mutationFn: change,
    onSuccess: async (result) => {
      await refresh();
      onDone(result);
    },
    // Someone else may have stopped or deleted it, or the keeper may have.
    onError: () => void refresh(),
  });
}
