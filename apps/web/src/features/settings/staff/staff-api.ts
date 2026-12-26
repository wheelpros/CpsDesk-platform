import {
  createdStaffSchema,
  staffFormOptionsSchema,
  staffHoldingsSchema,
  staffMemberSchema,
  staffPageSchema,
  staffRoleChangeSchema,
  type AssignableStaffRole,
  type CreatedStaff,
  type InviteStaff,
  type SetStaffActive,
  type StaffFormOptions,
  type StaffHoldings,
  type StaffMember,
  type StaffPage,
  type StaffRoleChange,
  type StaffRoleName,
  type StaffStatus,
  type UpdateStaff,
} from "@cpsdesk/contracts";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";
import { withParams } from "@/shared/lib/with-params";

const STAFF = "/settings/staff";
const nothing = z.null();

export interface StaffFilters {
  search?: string;
  role?: StaffRoleName;
  departmentId?: string;
  status?: StaffStatus;
}

export const staffApi = {
  page: (page: number, filters: StaffFilters): Promise<StaffPage> =>
    request(staffPageSchema, withParams(STAFF, { page, ...filters })),
  options: (): Promise<StaffFormOptions> => request(staffFormOptionsSchema, `${STAFF}/options`),
  invite: (input: InviteStaff): Promise<CreatedStaff> =>
    request(createdStaffSchema, STAFF, send("POST", input)),
  update: (id: string, input: UpdateStaff): Promise<StaffMember> =>
    request(staffMemberSchema, `${STAFF}/${id}`, send("PUT", input)),
  roleChange: (id: string, role: AssignableStaffRole): Promise<StaffRoleChange> =>
    request(staffRoleChangeSchema, withParams(`${STAFF}/${id}/role-change`, { role })),
  holdings: (id: string, to?: string): Promise<StaffHoldings> =>
    request(staffHoldingsSchema, withParams(`${STAFF}/${id}/holdings`, { to })),
  setActive: (id: string, input: SetStaffActive): Promise<StaffMember> =>
    request(staffMemberSchema, `${STAFF}/${id}/active`, send("PUT", input)),
  resendInvitation: (id: string): Promise<null> =>
    request(nothing, `${STAFF}/${id}/invitation`, send("POST")),
  cancelInvitation: (id: string): Promise<null> =>
    request(nothing, `${STAFF}/${id}/invitation`, send("DELETE")),
  changeEmail: (id: string, email: string): Promise<StaffMember> =>
    request(staffMemberSchema, `${STAFF}/${id}/email`, send("PUT", { email })),
  cancelEmailChange: (id: string): Promise<StaffMember> =>
    request(staffMemberSchema, `${STAFF}/${id}/email`, send("DELETE")),
};

/** Every staff list and choice; any change to a person refreshes them all. */
export const STAFF_KEY = ["settings", "staff"] as const;

export const staffPageQuery = (page: number, filters: StaffFilters) =>
  queryOptions({
    queryKey: [...STAFF_KEY, "page", page, filters],
    queryFn: () => staffApi.page(page, filters),
    placeholderData: keepPreviousData,
  });

export const staffOptionsQuery = queryOptions({
  queryKey: [...STAFF_KEY, "options"],
  queryFn: staffApi.options,
});

/*
 * Read just before a decision, so never from the cache. They sit outside
 * STAFF_KEY: the change they lead to must not load them again.
 */
const fresh = { staleTime: 0, gcTime: 0 };

export const staffHoldingsQuery = (id: string, to?: string) =>
  queryOptions({
    queryKey: ["settings", "staff-holdings", id, to],
    queryFn: () => staffApi.holdings(id, to),
    placeholderData: keepPreviousData,
    ...fresh,
  });

export const staffRoleChangeQuery = (id: string, role: AssignableStaffRole) =>
  queryOptions({
    queryKey: ["settings", "staff-role-change", id, role],
    queryFn: () => staffApi.roleChange(id, role),
    ...fresh,
  });
