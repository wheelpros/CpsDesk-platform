import { Pencil } from "lucide-react";
import { expect, it } from "vitest";
import { spokenLabel } from "./popup-action";

it("speaks the full name, and keeps the word on screen in it", () => {
  const action = { key: "x", icon: Pencil };
  expect(spokenLabel({ ...action, label: "Edit" })).toBe("Edit");
  expect(spokenLabel({ ...action, label: "Export to Excel", shortLabel: "Export" })).toBe(
    "Export to Excel",
  );
  expect(spokenLabel({ ...action, label: "Send again", shortLabel: "Resend" })).toBe(
    "Resend: Send again",
  );
});
