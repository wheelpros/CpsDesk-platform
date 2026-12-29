import { expect, it } from "vitest";
import { whatsappLink } from "./whatsapp-link";

it("keeps the number's digits only, as wa.me needs", () => {
  expect(whatsappLink("+44 (7700) 900-123")).toBe("https://wa.me/447700900123");
});
