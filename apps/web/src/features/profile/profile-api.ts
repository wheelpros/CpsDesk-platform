import {
  myPhotoSchema,
  myProfileSchema,
  myTeamSchema,
  type MyPhoto,
  type MyProfile,
  type MyTeam,
  type UpdateMyProfileInput,
} from "@cpsdesk/contracts";
import { queryOptions } from "@tanstack/react-query";
import { request, send } from "@/shared/lib/api";

/** The signed-in person's own page: their details, photo and, for a client, their team. */
export const profileApi = {
  profile: (): Promise<MyProfile> => request(myProfileSchema, "/me/profile"),
  update: (input: UpdateMyProfileInput): Promise<MyProfile> =>
    request(myProfileSchema, "/me/profile", send("PATCH", input)),
  uploadPhoto: (file: File): Promise<MyPhoto> => {
    const body = new FormData();
    body.append("photo", file);
    return request(myPhotoSchema, "/me/photo", { method: "PUT", body });
  },
  removePhoto: (): Promise<MyPhoto> => request(myPhotoSchema, "/me/photo", send("DELETE")),

  team: (): Promise<MyTeam> => request(myTeamSchema, "/me/team"),
  invite: (email: string): Promise<MyTeam> =>
    request(myTeamSchema, "/me/team/invites", send("POST", { email })),
  resend: (id: string): Promise<MyTeam> =>
    request(myTeamSchema, `/me/team/invites/${id}/resend`, send("POST")),
  revoke: (id: string): Promise<MyTeam> =>
    request(myTeamSchema, `/me/team/invites/${id}`, send("DELETE")),
  removeTeammate: (id: string): Promise<MyTeam> =>
    request(myTeamSchema, `/me/team/${id}`, send("DELETE")),
};

// Not under "me": that key is the session itself, and a 401 elsewhere must still sign the person out.
export const PROFILE = ["my-profile"] as const;
export const TEAM = ["my-team"] as const;

export const myProfileQuery = queryOptions({ queryKey: PROFILE, queryFn: profileApi.profile });
export const myTeamQuery = queryOptions({ queryKey: TEAM, queryFn: profileApi.team });
