import {
  departmentListSchema,
  departmentSchema,
  type Department,
  type DepartmentList,
} from "@cpsdesk/contracts";
import { queryOptions } from "@tanstack/react-query";
import { request, send } from "@/shared/lib/api";

const DEPARTMENTS = "/settings/departments";

export const departmentsApi = {
  list: (): Promise<DepartmentList> => request(departmentListSchema, DEPARTMENTS),
  create: (name: string): Promise<Department> =>
    request(departmentSchema, DEPARTMENTS, send("POST", { name })),
  rename: (id: string, name: string): Promise<Department> =>
    request(departmentSchema, `${DEPARTMENTS}/${id}`, send("PUT", { name })),
  setArchived: (id: string, archived: boolean): Promise<Department> =>
    request(departmentSchema, `${DEPARTMENTS}/${id}/archived`, send("PUT", { archived })),
};

/** The staff form's choices list open departments, so they refresh with any change here. */
export const DEPARTMENTS_KEY = ["settings", "departments"] as const;
export const departmentsQuery = queryOptions({
  queryKey: DEPARTMENTS_KEY,
  queryFn: departmentsApi.list,
});
