import {
  approvedSignUpSchema,
  clientPageSchema,
  clientProfileSchema,
  clientStaffTeamSchema,
  createdClientSchema,
  mergePreviewSchema,
  signUpRequestDetailSchema,
  signUpRequestPageSchema,
  type ApprovedSignUp,
  type ClientPage,
  type ClientProfile,
  type ClientStaffTeam,
  type CreatedClient,
  type InviteClient,
  type MergePreview,
  type SignUpRequestDetail,
  type SignUpRequestPage,
  type UpdateClientDetailsInput,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";

export interface ListQuery {
  page: number;
  search: string;
}

const listPath = (path: string, { page, search }: ListQuery) => {
  const params = new URLSearchParams({ page: String(page) });
  if (search.trim()) params.set("search", search.trim());
  return `${path}?${params}`;
};

const nothing = z.null();

/** The staff side of clients: the list, the sign-up queue and one client's profile. */
export const clientsApi = {
  page: (query: ListQuery): Promise<ClientPage> =>
    request(clientPageSchema, listPath("/clients", query)),
  invite: (input: InviteClient): Promise<CreatedClient> =>
    request(createdClientSchema, "/clients", send("POST", input)),

  signUps: (query: ListQuery): Promise<SignUpRequestPage> =>
    request(signUpRequestPageSchema, listPath("/clients/sign-ups", query)),
  signUp: (id: string): Promise<SignUpRequestDetail> =>
    request(signUpRequestDetailSchema, `/clients/sign-ups/${id}`),
  approve: (id: string): Promise<ApprovedSignUp> =>
    request(approvedSignUpSchema, `/clients/sign-ups/${id}/approve`, send("POST")),
  reject: (id: string) => request(nothing, `/clients/sign-ups/${id}/reject`, send("POST")),

  profile: (id: string): Promise<ClientProfile> => request(clientProfileSchema, `/clients/${id}`),
  updateDetails: (id: string, input: UpdateClientDetailsInput): Promise<ClientProfile> =>
    request(clientProfileSchema, `/clients/${id}`, send("PATCH", input)),
  saveNote: (id: string, body: string) =>
    request(nothing, `/clients/${id}/note`, send("PUT", { body })),
  delete: (id: string, ownerEmail: string | null) =>
    request(nothing, `/clients/${id}`, send("DELETE", { confirm: "DELETE", ownerEmail })),

  removePerson: (id: string, personId: string) =>
    request(nothing, `/clients/${id}/people/${personId}`, send("DELETE")),
  changeOwner: (id: string, personId: string) =>
    request(nothing, `/clients/${id}/owner`, send("POST", { personId, confirm: "OWNER" })),
  mergePreview: (id: string, from: string): Promise<MergePreview> =>
    request(mergePreviewSchema, `/clients/${id}/merge-preview?from=${encodeURIComponent(from)}`),
  merge: (id: string, from: string) =>
    request(nothing, `/clients/${id}/merge`, send("POST", { from, confirm: "MERGE" })),

  staff: (id: string): Promise<ClientStaffTeam> =>
    request(clientStaffTeamSchema, `/clients/${id}/staff`),
  addStaff: (id: string, userId: string): Promise<ClientStaffTeam> =>
    request(clientStaffTeamSchema, `/clients/${id}/staff`, send("POST", { userId })),
  removeStaff: (id: string, userId: string): Promise<ClientStaffTeam> =>
    request(clientStaffTeamSchema, `/clients/${id}/staff/${userId}`, send("DELETE")),
};
