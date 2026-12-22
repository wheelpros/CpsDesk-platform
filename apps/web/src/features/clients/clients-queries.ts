import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { clientsApi, type ListQuery } from "./clients-api";

/** Every clients query starts with this key, so one invalidation refreshes them all. */
export const CLIENTS = ["clients"] as const;

export const clientPageQuery = (query: ListQuery) =>
  queryOptions({
    queryKey: [...CLIENTS, "page", query],
    queryFn: () => clientsApi.page(query),
    placeholderData: keepPreviousData,
  });

export const signUpPageQuery = (query: ListQuery) =>
  queryOptions({
    queryKey: [...CLIENTS, "sign-ups", query],
    queryFn: () => clientsApi.signUps(query),
    placeholderData: keepPreviousData,
  });

export const signUpQuery = (id: string) =>
  queryOptions({ queryKey: [...CLIENTS, "sign-up", id], queryFn: () => clientsApi.signUp(id) });

export const clientProfileQuery = (id: string) =>
  queryOptions({ queryKey: [...CLIENTS, "profile", id], queryFn: () => clientsApi.profile(id) });

/** Who has joined a client's account, for choosing one of them. */
export const clientMembersQuery = (id: string) =>
  queryOptions({ queryKey: [...CLIENTS, "members", id], queryFn: () => clientsApi.members(id) });

export const clientStaffQuery = (id: string) =>
  queryOptions({ queryKey: [...CLIENTS, "staff", id], queryFn: () => clientsApi.staff(id) });
