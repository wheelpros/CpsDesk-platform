import {
  personPermissionsSchema,
  rolePermissionsSchema,
  staffOptionSchema,
  type PersonPermissionChanges,
  type PersonPermissions,
  type RolePermissionChanges,
  type RolePermissions,
} from "@cpsdesk/contracts";
import { queryOptions } from "@tanstack/react-query";
import { request, send } from "@/shared/lib/api";

const PERMISSIONS = "/settings/permissions";

export const permissionsApi = {
  roles: (): Promise<RolePermissions> => request(rolePermissionsSchema, `${PERMISSIONS}/roles`),
  saveRoles: (changes: RolePermissionChanges["changes"]): Promise<RolePermissions> =>
    request(rolePermissionsSchema, `${PERMISSIONS}/roles`, send("PUT", { changes })),
  person: (id: string): Promise<PersonPermissions> =>
    request(personPermissionsSchema, `${PERMISSIONS}/people/${id}`),
  savePerson: (
    id: string,
    changes: PersonPermissionChanges["changes"],
  ): Promise<PersonPermissions> =>
    request(personPermissionsSchema, `${PERMISSIONS}/people/${id}`, send("PUT", { changes })),
};

/** Role changes move everyone's answer, so a role save drops every cached person too. */
export const PERMISSIONS_KEY = ["settings", "permissions"] as const;

export const permissionPeopleQuery = queryOptions({
  queryKey: [...PERMISSIONS_KEY, "people"],
  queryFn: () => request(staffOptionSchema.array(), `${PERMISSIONS}/people`),
});

export const rolePermissionsQuery = queryOptions({
  queryKey: [...PERMISSIONS_KEY, "roles"],
  queryFn: permissionsApi.roles,
});

export const personPermissionsQuery = (id: string) =>
  queryOptions({
    queryKey: [...PERMISSIONS_KEY, "person", id],
    queryFn: () => permissionsApi.person(id),
  });
