import { useMutation, useQueryClient } from "@tanstack/react-query";
import { STAFF_KEY } from "./staff-api";

/** Any change to a person refreshes every staff list and the pickers. */
export function useStaffChange<T, R>(
  change: (input: T) => Promise<R>,
  onDone: (result: R) => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: STAFF_KEY });
      onDone(result);
    },
  });
}
