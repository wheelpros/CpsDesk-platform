import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiRequestError } from "@/shared/lib/api";
import { PERMISSIONS_KEY } from "../permissions/permissions-api";
import { STAFF_KEY } from "./staff-api";

/**
 * Any change to a person refreshes every staff list and the pickers. The window
 * closes once the list is current, so focus never goes back to a row that is
 * about to disappear.
 */
export function useStaffChange<T, R>(
  change: (input: T) => Promise<R>,
  onDone: (result: R) => void,
) {
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: PERMISSIONS_KEY });
    return queryClient.invalidateQueries({ queryKey: STAFF_KEY });
  };
  return useMutation({
    mutationFn: change,
    onSuccess: async (result) => {
      await refresh();
      onDone(result);
    },
    onError: (error) => {
      // Opening the person again then starts from what the other save left.
      if (error instanceof ApiRequestError && error.code === "staff_changed") void refresh();
    },
  });
}
