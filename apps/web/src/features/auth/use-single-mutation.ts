import { useMutation, type UseMutationResult } from "@tanstack/react-query";
import { useCallback, useRef } from "react";

/**
 * A mutation that ignores every call while one is on its way. `isPending` alone
 * misses the second click of a double click, which lands before the page redraws.
 */
export function useSingleMutation<TData, TInput>(
  mutationFn: (input: TInput) => Promise<TData>,
  onSuccess?: () => void,
): UseMutationResult<TData, Error, TInput> {
  const isBusy = useRef(false);
  const mutation = useMutation({
    mutationFn,
    onSuccess,
    onSettled: () => {
      isBusy.current = false;
    },
  });
  const { mutate: start } = mutation;
  const mutate = useCallback<typeof start>(
    (...call) => {
      if (isBusy.current) return;
      isBusy.current = true;
      start(...call);
    },
    [start],
  );
  return { ...mutation, mutate };
}
