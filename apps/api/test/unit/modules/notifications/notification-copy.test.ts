import type { NotificationType } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { notificationSentence } from "../../../../src/modules/notifications/deliver/notification-copy";

describe("the push line for a notice", () => {
  it("is written in the reader's language, with the title isolated", () => {
    const params = { title: "Brand survey", actor: "Mona" };
    expect(notificationSentence("forms.answered", params, "en")).toBe(
      "⁨Mona⁩ answered ⁨Brand survey⁩",
    );
    expect(notificationSentence("forms.answered", params, "ar")).toContain("أجاب");
  });

  it("is empty for a type the catalogue doesn't know", () => {
    expect(notificationSentence("toString" as NotificationType, {}, "en")).toBe("");
  });
});
