import {
  myCompanySchema,
  myTeamSchema,
  type MyCompany,
  type InviteTeammateInput,
  type MyTeam,
  type UpdateMyCompanyInput,
} from "@cpsdesk/contracts";
import { queryOptions } from "@tanstack/react-query";
import { request, send } from "@/shared/lib/api";

/** A client owner's Settings: their company, its logo and its team. */
export const companyApi = {
  company: (): Promise<MyCompany> => request(myCompanySchema, "/me/company"),
  update: (input: UpdateMyCompanyInput): Promise<MyCompany> =>
    request(myCompanySchema, "/me/company", send("PATCH", input)),
  uploadLogo: (file: File): Promise<MyCompany> => {
    const body = new FormData();
    body.append("logo", file);
    return request(myCompanySchema, "/me/company/logo", { method: "PUT", body });
  },
  removeLogo: (): Promise<MyCompany> =>
    request(myCompanySchema, "/me/company/logo", send("DELETE")),

  team: (): Promise<MyTeam> => request(myTeamSchema, "/me/team"),
  invite: (input: InviteTeammateInput): Promise<MyTeam> =>
    request(myTeamSchema, "/me/team/invites", send("POST", input)),
  resend: (id: string): Promise<MyTeam> =>
    request(myTeamSchema, `/me/team/invites/${id}/resend`, send("POST")),
  revoke: (id: string): Promise<MyTeam> =>
    request(myTeamSchema, `/me/team/invites/${id}`, send("DELETE")),
  removeTeammate: (id: string): Promise<MyTeam> =>
    request(myTeamSchema, `/me/team/${id}`, send("DELETE")),
};

export const COMPANY = ["my-company"] as const;
export const TEAM = ["my-team"] as const;

export const myCompanyQuery = queryOptions({ queryKey: COMPANY, queryFn: companyApi.company });
export const myTeamQuery = queryOptions({ queryKey: TEAM, queryFn: companyApi.team });
