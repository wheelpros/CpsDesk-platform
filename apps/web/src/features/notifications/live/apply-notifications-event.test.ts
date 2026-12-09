import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { shellCountsQuery } from "@/app/shell/shell-queries";
import { applyNotificationsEvent } from "./apply-notifications-event";

const changed = (unread: number, arrived: boolean) =>
  JSON.stringify({ type: "notifications.changed", unread, arrived });

describe("a live notifications event", () => {
  it("sets the badge to the new unread count", () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(shellCountsQuery.queryKey, { messages: 2, notifications: 1 });
    expect(applyNotificationsEvent(queryClient, changed(4, true))).toMatchObject({ arrived: true });
    expect(queryClient.getQueryData(shellCountsQuery.queryKey)).toEqual({
      messages: 2,
      notifications: 4,
    });
  });

  it("leaves other modules' events alone", () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(shellCountsQuery.queryKey, { notifications: 1 });
    expect(applyNotificationsEvent(queryClient, '{"type":"message.created"}')).toBeNull();
    expect(applyNotificationsEvent(queryClient, "not json")).toBeNull();
    expect(queryClient.getQueryData(shellCountsQuery.queryKey)).toEqual({ notifications: 1 });
  });
});
