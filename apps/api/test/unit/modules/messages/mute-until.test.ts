import { MUTED_ALWAYS_UNTIL } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { muteUntil } from "../../../../src/modules/messages/notify/mute/mute-until";

const now = new Date("2026-12-06T10:00:00Z");

describe("muteUntil", () => {
  it("ends eight hours or a week from now", () => {
    expect(muteUntil("8h", now)?.toISOString()).toBe("2026-12-06T18:00:00.000Z");
    expect(muteUntil("1w", now)?.toISOString()).toBe("2026-12-13T10:00:00.000Z");
  });

  it("keeps an 'always' mute on, and turns it off with null", () => {
    expect(muteUntil("always", now)?.toISOString()).toBe(MUTED_ALWAYS_UNTIL);
    expect(muteUntil("off", now)).toBeNull();
  });
});
