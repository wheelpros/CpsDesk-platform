import { signedInDevicePageSchema, type SignedInDevicePage } from "@cpsdesk/contracts";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";

const MINE = "/me/devices";

export const devicesApi = {
  page: (page: number): Promise<SignedInDevicePage> =>
    request(signedInDevicePageSchema, `${MINE}?page=${page}`),
  signOut: (id: string) => request(z.null(), `${MINE}/${id}`, send("DELETE")),
};

/** Keyed by person, so switching accounts never shows the last person's devices. */
export const devicesKey = (userId: string) => ["my-devices", userId] as const;

export const myDevicesQuery = (userId: string, page: number) =>
  queryOptions({
    queryKey: [...devicesKey(userId), page],
    queryFn: () => devicesApi.page(page),
    placeholderData: keepPreviousData,
  });
