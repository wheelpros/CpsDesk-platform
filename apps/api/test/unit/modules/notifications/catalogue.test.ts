import { describe, expect, it } from "vitest";
import {
  CATEGORIES_FOR,
  DEFAULT_CHANNELS,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_KINDS,
} from "@cpsdesk/contracts";
import { NOTIFICATION_CATEGORIES as STORED_CATEGORIES } from "@cpsdesk/db";

describe("notification categories", () => {
  it("are the ones the database accepts", () => {
    expect([...STORED_CATEGORIES].sort()).toEqual([...NOTIFICATION_CATEGORIES].sort());
  });

  it("each have defaults", () => {
    expect(Object.keys(DEFAULT_CHANNELS).sort()).toEqual([...NOTIFICATION_CATEGORIES].sort());
  });

  it("cover every kind that each side can receive", () => {
    const offered = new Set([...CATEGORIES_FOR.staff, ...CATEGORIES_FOR.client]);
    for (const [type, kind] of Object.entries(NOTIFICATION_KINDS)) {
      expect(offered.has(kind.category), type).toBe(true);
    }
  });
});
