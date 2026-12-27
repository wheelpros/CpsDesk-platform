import { QueryClient, QueryObserver } from "@tanstack/react-query";
import type { CurrentUser } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { meQuery } from "@/features/auth/use-session";
import { viewAs } from "./view-as";

const client: CurrentUser = {
  id: "00000000-0000-4000-8000-000000000002",
  kind: "client",
  role: null,
  name: "Northwind Owner",
  email: "client@demo.test",
  locale: null,
  permissions: [],
  ownsCompany: true,
};

describe("viewAs", () => {
  it("reloads what is on screen as the new account and keeps the agency", async () => {
    const queryClient = new QueryClient();
    let loads = 0;
    const onScreen = new QueryObserver(queryClient, {
      queryKey: ["clients"],
      queryFn: async () => `load ${++loads}`,
    });
    const unsubscribe = onScreen.subscribe(() => {});
    await onScreen.refetch();
    queryClient.setQueryData(["agency"], "branding");
    queryClient.setQueryData(["projects"], "the previous account's projects");

    await viewAs(queryClient, client);

    expect(queryClient.getQueryData(meQuery.queryKey)).toEqual(client);
    expect(queryClient.getQueryData(["clients"])).toBe(`load ${loads}`);
    expect(loads).toBeGreaterThan(1);
    expect(queryClient.getQueryData(["projects"])).toBeUndefined();
    expect(queryClient.getQueryData(["agency"])).toBe("branding");
    unsubscribe();
  });
});
