import {
  currentUserSchema,
  demoAccountsSchema,
  type CurrentUser,
  type DemoAccount,
} from "@cpsdesk/contracts";
import { queryOptions } from "@tanstack/react-query";
import { request, send } from "@/shared/lib/api";

/** The demo site's account switcher. The API answers 404 outside demo mode. */
export const demoApi = {
  accounts: (): Promise<DemoAccount[]> => request(demoAccountsSchema, "/demo/accounts"),
  switchTo: (userId: string): Promise<CurrentUser> =>
    request(currentUserSchema, "/demo/accounts/switch", send("POST", { userId })),
};

export const demoAccountsQuery = queryOptions({
  queryKey: ["demo-accounts"],
  queryFn: demoApi.accounts,
  staleTime: 5 * 60_000,
});
