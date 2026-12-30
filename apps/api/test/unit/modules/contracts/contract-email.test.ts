import { LOCALES } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import type { ContractMessage } from "../../../../src/modules/contracts/notify/contract-copy";
import { contractEmail } from "../../../../src/modules/contracts/notify/contract.email";

const TITLE = "Website relaunch";
const MESSAGES: ContractMessage[] = [
  { event: "to_sign", title: TITLE },
  { event: "signed", title: TITLE, by: "Sam Signer" },
  { event: "complete", title: TITLE },
  { event: "changes_requested", title: TITLE, by: "Sam Signer" },
  { event: "ending", title: TITLE, endsOn: "2027-03-09" },
];

const emailOf = (message: ContractMessage, locale: (typeof LOCALES)[number]) =>
  contractEmail({
    message,
    locale,
    brand: { name: "Acme Studio", color: null },
    to: "someone@acme.test",
    url: "https://acme.test/documents/contracts/1",
  });

describe("emails about contracts", () => {
  it.each(LOCALES)("name the contract and link to it in %s", (locale) => {
    for (const message of MESSAGES) {
      const { subject, text } = emailOf(message, locale);
      expect(subject).toContain(TITLE);
      expect(text).toContain("https://acme.test/documents/contracts/1");
      if ("by" in message) expect(text).toContain(message.by);
      if ("endsOn" in message) expect(text).toMatch(/2027|٢٠٢٧/);
    }
  });

  it("write the last day out in the reader's language", () => {
    expect(emailOf(MESSAGES[4]!, "en").text).toContain("March");
    expect(emailOf(MESSAGES[4]!, "de").text).toContain("9. März 2027");
  });
});
