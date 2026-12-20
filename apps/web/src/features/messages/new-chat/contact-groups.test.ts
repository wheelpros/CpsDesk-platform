import type { ChatContact } from "@cpsdesk/contracts";
import { expect, it } from "vitest";
import { groupsFor } from "./contact-groups";

const contact = (userId: string, id: string, jobTitle: string): ChatContact => ({
  userId,
  name: "Sam",
  clientId: id,
  role: "client",
  jobTitle,
  company: { id, name: id },
  clientRole: "teammate",
  photoUrl: null,
  chatId: null,
});
it("keeps namesakes separate and finds a person by company, role or title", () => {
  const contacts = [
    contact("one", "Nile", "Founder"),
    contact("two", "Nile", "Design"),
    contact("three", "Dune", "Finance"),
  ];
  const find = (query: string) =>
    groupsFor(contacts, query, () => "Teammate").map((group) =>
      group.contacts.map((person) => person.userId),
    );
  expect(find("sam")).toEqual([["one", "two"], ["three"]]);
  expect(find("dune")).toEqual([["three"]]);
  expect(find("design")).toEqual([["two"]]);
  expect(find("teammate")).toHaveLength(2);
});
