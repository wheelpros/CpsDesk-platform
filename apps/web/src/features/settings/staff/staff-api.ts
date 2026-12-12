import {
  createdStaffSchema,
  staffFormOptionsSchema,
  staffMemberSchema,
  staffPageSchema,
  type CreatedStaff,
  type InviteStaff,
  type StaffFormOptions,
  type StaffMember,
  type StaffPage,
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
  setActive: (id: string, active: boolean): Promise<StaffMember> =>
    request(staffMemberSchema, `${STAFF}/${id}/active`, send("PUT", { active })),
  resendInvitation: (id: string): Promise<null> =>
    request(nothing, `${STAFF}/${id}/invitation`, send("POST")),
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
