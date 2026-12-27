import {
  currentUserSchema,
  demoAccountsSchema,
  demoAllowanceSchema,
  demoDoorSchema,
  demoInvitationSchema,
} from "@cpsdesk/contracts";
import { queryOptions } from "@tanstack/react-query";
import { request, send } from "@/shared/lib/api";

/** The demo site's account switcher and its visitors' own demos. The API answers 404 anywhere else. */
export const demoApi = {
  accounts: () => request(demoAccountsSchema, "/demo/accounts"),
  switchTo: (userId: string) =>
    request(currentUserSchema, "/demo/accounts/switch", send("POST", { userId })),
  allowance: () => request(demoAllowanceSchema, "/demo/allowance"),
  /** What a personal link says. Opens nothing. */
  look: (code: string) => request(demoInvitationSchema, "/demo/entry/look", send("POST", { code })),
  open: (code: string) => request(demoDoorSchema, "/demo/entry/open", send("POST", { code })),
  /** On the demo's own address, with the pass that opening the link gave. */
  enter: (pass: string) => request(currentUserSchema, "/demo/entry/enter", send("POST", { pass })),
};

export const demoAccountsQuery = queryOptions({
  queryKey: ["demo-accounts"],
  queryFn: demoApi.accounts,
  staleTime: 5 * 60_000,
});

/** What a visitor can still add and delete. Every change they make asks again. */
export const demoAllowanceQuery = queryOptions({
  queryKey: ["demo-allowance"],
  queryFn: demoApi.allowance,
  staleTime: 60_000,
});
