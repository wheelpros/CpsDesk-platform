import { describe, expect, it } from "vitest";
import {
  unreadDigestEmail,
  type DigestChat,
} from "../../../../src/modules/messages/digest/unread-digest.email";

const brand = { name: "Acme", color: "#123456" };
const chat = (name: string, unread = 1): DigestChat => ({
  name,
  unread,
});
const email = (chats: DigestChat[], locale: "en" | "ar" = "en") =>
  unreadDigestEmail({ locale, brand, to: "owner@acme.test", chats, url: "https://acme/messages" });

describe("unreadDigestEmail", () => {
  it("adds up the unread messages of every chat in the subject", () => {
    expect(email([chat("Sara", 2), chat("Omar", 3)]).subject).toBe("You have 5 unread messages");
    expect(email([chat("Sara")], "ar").subject).toBe("لديك رسالة غير مقروءة");
  });

  it("lists five chats and sums up the rest", () => {
    const chats = ["A", "B", "C", "D", "E", "F", "G"].map((name) => chat(name));
    const { text } = email(chats);
    expect(text).toContain("\u2068E\u2069 (1)");
    expect(text).not.toContain("\u2068F\u2069");
    expect(text).toContain("And 2 more chats.");
  });

  it("uses the sender name only", () => {
    expect(email([chat("Sara")]).text).toContain("New message from \u2068Sara\u2069 (1)\n");
  });
});
