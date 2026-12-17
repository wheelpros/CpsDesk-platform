import { describe, expect, it } from "vitest";
import { toConnection } from "../../../src/modules/connected-apps/grants/connection-view";

const DAY_MS = 24 * 60 * 60 * 1000;
const createdAt = new Date("2026-12-01T09:00:00.000Z");
const daysLater = (days: number) => new Date(createdAt.getTime() + days * DAY_MS);

const row = (expiresAt: Date) => ({
  id: "00000000-0000-4000-8000-000000000001",
  applicationId: "cpsdesk-chatgpt",
  createdAt,
  lastUsedAt: null,
  expiresAt,
  consent: { version: 1, approved: { whoami: [] } },
});

describe("when a connection stops working", () => {
  it.each([
    ["the provider's 14 days run out before the approval", daysLater(30), daysLater(14)],
    ["the approval ends first", daysLater(3), daysLater(3)],
  ])("%s", (_, expiresAt, stops) => {
    expect(toConnection(row(expiresAt), []).expiresAt).toBe(stops.toISOString());
  });
});
