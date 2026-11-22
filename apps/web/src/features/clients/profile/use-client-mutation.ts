import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CLIENTS } from "../clients-queries";

/**
 * A change to a client that refreshes every clients query once it lands, so
 * the list, the profile and the team never disagree.
 */
export function useClientMutation<TInput, TResult>(
  mutationFn: (input: TInput) => Promise<TResult>,
  onDone?: (result: TResult, input: TInput) => void | Promise<void>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async (result, input) => {
      await onDone?.(result, input);
      await queryClient.invalidateQueries({ queryKey: CLIENTS });
    },
  });
}
