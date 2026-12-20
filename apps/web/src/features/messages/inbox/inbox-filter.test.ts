import type { ChatSummary } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { filterChats } from "./inbox-filter";

const chat = (name: string, kind: ChatSummary["kind"]) =>
  ({ id: name, kind, counterpart: { name } }) as ChatSummary;
const chats = [
  chat("Northwind Trading", "client"),
  chat("Sara Adel", "staff"),
  chat("مها", "staff"),
];
const names = (list: ChatSummary[]) => list.map((c) => c.counterpart.name);

describe("filterChats", () => {
  it("splits clients from the team", () => {
    expect(names(filterChats(chats, "clients", ""))).toEqual(["Northwind Trading"]);
    expect(names(filterChats(chats, "team", ""))).toEqual(["Sara Adel", "مها"]);
    expect(filterChats(chats, "all", "")).toHaveLength(3);
  });

  it("finds a name in any case or script", () => {
    expect(names(filterChats(chats, "all", "  sara "))).toEqual(["Sara Adel"]);
    expect(names(filterChats(chats, "all", "مه"))).toEqual(["مها"]);
  });
});

it("combines unread only with person or company matches", () => {
  const person = chat("Nora", "client");
  person.counterpart.company = { id: "one", name: "Northwind Trading" };
  person.unread = 2;
  const all = [...chats, person];
  expect(filterChats(all, "clients", "northwind", true)).toEqual([person]);
  expect(filterChats(all, "all", "nora", true)).toEqual([person]);
  expect(filterChats(all, "team", "", true)).toEqual([]);
});
