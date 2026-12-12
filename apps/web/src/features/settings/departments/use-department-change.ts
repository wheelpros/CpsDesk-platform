import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Department } from "@cpsdesk/contracts";
import { STAFF_KEY } from "../staff/staff-api";
import { DEPARTMENTS_KEY } from "./departments-api";

/** Staff rows and the staff form show department names, so both refresh after a change. */
export function useDepartmentChange<T>(
  change: (input: T) => Promise<Department>,
  onDone: (department: Department) => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: (department) => {
      void queryClient.invalidateQueries({ queryKey: DEPARTMENTS_KEY });
      void queryClient.invalidateQueries({ queryKey: STAFF_KEY });
      onDone(department);
    },
  });
}
