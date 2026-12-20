import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";
import { dayKey, dayLabel, lastSeen, listTime } from "./chat-time";

const t = ((key: string, values?: Record<string, string>) =>
  values ? `${key} ${JSON.stringify(values)}` : key) as unknown as TFunction;
const now = new Date(2026, 11, 5, 15, 0);
const at = (day: number, hour = 14, year = 2026) => new Date(year, 11, day, hour, 5).toISOString();

describe("chat times", () => {
  it("group by the reader's calendar day", () => {
    expect(dayKey(at(5, 0))).toBe(dayKey(at(5, 23)));
    expect(dayKey(at(4, 23))).not.toBe(dayKey(at(5, 0)));
  });

  it("name today and yesterday, and date anything older", () => {
    expect(dayLabel(at(5), "en", t, now)).toBe("messages.time.today");
    expect(dayLabel(at(4, 1), "en", t, now)).toBe("messages.time.yesterday");
    expect(dayLabel(at(1), "en", t, now)).toBe("1 Dec");
    expect(dayLabel(at(1, 14, 2025), "en", t, now)).toBe("1 Dec 2025");
  });

  it("show the time for today's chats in the list", () => {
    expect(listTime(at(5), "en", t, now)).toBe("14:05");
    expect(listTime(at(4), "en", t, now)).toBe("messages.time.yesterday");
  });

  it("keep Western digits in Arabic", () => {
    expect(listTime(at(5), "ar", t, now)).toMatch(/^02:05/);
  });

  it("say when the other side was last seen", () => {
    expect(lastSeen(at(5), "en", t, now)).toBe(
      'messages.presence.seenToday {"time":"\u206614:05\u2069"}',
    );
    expect(lastSeen(at(1), "en", t, now)).toBe(
      'messages.presence.seenOn {"date":"1 Dec","time":"\u206614:05\u2069"}',
    );
  });
});
