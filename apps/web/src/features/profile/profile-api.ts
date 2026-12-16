import {
  myPhotoSchema,
  myProfileSchema,
  type MyPhoto,
  type MyProfile,
  type UpdateMyProfileInput,
} from "@cpsdesk/contracts";
import { queryOptions } from "@tanstack/react-query";
import { request, send } from "@/shared/lib/api";

/** The signed-in person's own page: their details and photo. */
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
};

// Not under "me": that key is the session itself, and a 401 elsewhere must still sign the person out.
export const PROFILE = ["my-profile"] as const;

export const myProfileQuery = queryOptions({ queryKey: PROFILE, queryFn: profileApi.profile });
