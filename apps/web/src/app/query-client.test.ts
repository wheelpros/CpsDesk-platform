import type { CurrentUser, DemoAllowance } from "@cpsdesk/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { authApi } from "@/features/auth/auth-api";
import { replaceSession } from "@/features/auth/session-cache";
import { meQuery } from "@/features/auth/use-session";
import { demoAllowanceQuery } from "@/features/demo/demo-api";
import { AGENCY_KEY } from "@/shared/agency/agency-context";
import { ApiRequestError } from "@/shared/lib/api";
import { createQueryClient } from "./query-client";
import { shellCountsQuery } from "./shell/shell-queries";

const user: CurrentUser = {
  id: "00000000-0000-4000-8000-000000000001",
  kind: "client",
  role: null,
  name: "Owner",
  email: "owner@acme.test",
  locale: null,
  permissions: [],
  ownsCompany: true,
};
const next = { ...user, id: "00000000-0000-4000-8000-000000000002" };
const expired = new ApiRequestError(401, "unauthorized", "Expired");
const counts = shellCountsQuery.queryKey;

function signedIn() {
  const client = createQueryClient();
  replaceSession(client, user);
  client.setQueryData(["agency", "slides"], "public");
  client.setQueryData(counts, { notifications: 9 });
  return client;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("session boundaries", () => {
  it("drops private answers on a 401 while keeping the agency", async () => {
    const client = signedIn();
    await expect(
      client.fetchQuery({
        queryKey: ["projects"],
        queryFn: async () => {
          throw expired;
        },
      }),
    ).rejects.toBe(expired);
    expect(client.getQueryData(meQuery.queryKey)).toBeNull();
    expect(client.getQueryData(counts)).toBeUndefined();
    expect(client.getQueryData(["agency", "slides"])).toBe("public");
  });

  it("forgets the badges when a session refresh discovers expiry", async () => {
    const client = signedIn();
    vi.spyOn(authApi, "me").mockRejectedValueOnce(expired);
    await expect(client.fetchQuery({ ...meQuery, staleTime: 0 })).resolves.toBeNull();
    expect(client.getQueryData(counts)).toBeUndefined();
  });

  it("reuses fresh counts only while the session refresh finds the same account", async () => {
    const client = signedIn();
    vi.spyOn(authApi, "me").mockResolvedValueOnce(user).mockResolvedValueOnce(next);
    await client.fetchQuery({ ...meQuery, staleTime: 0 });
    const load = vi.fn(async () => ({ notifications: 1 }));
    const query = { ...shellCountsQuery, queryFn: load };
    expect(await client.fetchQuery(query)).toEqual({ notifications: 9 });
    expect(load).not.toHaveBeenCalled();
    await client.fetchQuery({ ...meQuery, staleTime: 0 });
    expect(await client.fetchQuery(query)).toEqual({ notifications: 1 });
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("drops stale counts when access changes for the same account", async () => {
    const client = signedIn();
    const staff: CurrentUser = {
      ...user,
      kind: "staff",
      role: "admin",
      ownsCompany: false,
      permissions: ["pages.messages", "pages.notifications"],
    };
    client.setQueryData(meQuery.queryKey, staff);
    vi.spyOn(authApi, "me")
      .mockResolvedValueOnce({ ...staff, permissions: [...staff.permissions].reverse() })
      .mockResolvedValueOnce({ ...staff, permissions: ["pages.messages"] });
    await client.fetchQuery({ ...meQuery, staleTime: 0 });
    expect(client.getQueryData(counts)).toEqual({ notifications: 9 });
    await client.fetchQuery({ ...meQuery, staleTime: 0 });
    expect(client.getQueryData(counts)).toBeUndefined();
    expect(client.getQueryData(["agency", "slides"])).toBe("public");
  });

  it("ignores late session and private reads from before the next sign-in", async () => {
    const client = signedIn();
    let finish!: (value: CurrentUser) => void;
    vi.spyOn(authApi, "me").mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const session = client.fetchQuery({ ...meQuery, staleTime: 0 });
    const projects = client.fetchQuery({ queryKey: ["projects"], queryFn: async () => "private" });
    replaceSession(client, next);
    client.setQueryData(counts, { notifications: 1 });
    finish(user);
    const results = await Promise.allSettled([session, projects]);
    expect(results[0]).toEqual({ status: "fulfilled", value: next });
    expect(results[1].status).toBe("rejected");
    expect(client.getQueryData(["projects"])).toBeUndefined();
    expect(client.getQueryData(meQuery.queryKey)).toEqual(next);
    expect(client.getQueryData(counts)).toEqual({ notifications: 1 });
  });
});

describe("temporary overload", () => {
  it.each([429, 503])(
    "does not automatically retry HTTP %s and recovers on the next read",
    async (status) => {
      const client = signedIn();
      const error = new ApiRequestError(status, "unavailable", "Try later");
      const load = vi.fn().mockRejectedValueOnce(error).mockResolvedValueOnce({ notifications: 2 });
      const query = { ...shellCountsQuery, queryFn: load, staleTime: 0 };
      await expect(client.fetchQuery(query)).rejects.toBe(error);
      expect(load).toHaveBeenCalledTimes(1);
      expect(client.getQueryData(meQuery.queryKey)).toEqual(user);
      expect(client.getQueryData(counts)).toEqual({ notifications: 9 });
      expect(await client.fetchQuery(query)).toEqual({ notifications: 2 });
      expect(load).toHaveBeenCalledTimes(2);
    },
  );
});

describe("a visitor's demo", () => {
  const ended = new ApiRequestError(410, "demo_ended", "Ended");

  it("asks about its agency again once an answer says it has ended", async () => {
    const client = signedIn();
    client.setQueryData(AGENCY_KEY, "open");
    const failing = { queryKey: ["projects"], queryFn: () => Promise.reject(ended) };
    await expect(client.fetchQuery(failing)).rejects.toThrow();
    expect(client.getQueryState(AGENCY_KEY)?.isInvalidated).toBe(true);
    expect(client.getQueryState([...AGENCY_KEY, "slides"])?.isInvalidated).toBe(false);
  });

  it("counts again after every change", async () => {
    const client = signedIn();
    client.setQueryData(demoAllowanceQuery.queryKey, {} as DemoAllowance);
    await client
      .getMutationCache()
      .build(client, { mutationFn: () => Promise.resolve() })
      .execute(undefined);
    expect(client.getQueryState(demoAllowanceQuery.queryKey)?.isInvalidated).toBe(true);
  });
});
