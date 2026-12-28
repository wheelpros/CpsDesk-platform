import { expect, it } from "vitest";
import { inputRows } from "./input-rows";

const inputs = {
  all: ["caption", "link", "image"] as const,
  labelOf: (input: string) => input.toUpperCase(),
  state: { caption: true, link: false, image: false },
};
const people = [
  { id: "u1", name: "Lina" },
  { id: "u2", name: "Karim" },
];

it("lists each given input once, in the form's order, with everyone who has it", () => {
  const teammates = [
    { userId: "u1", inputs: ["link" as const, "caption" as const] },
    { userId: "u2", inputs: ["link" as const] },
  ];
  expect(inputRows(inputs, teammates, people)).toEqual([
    { input: "caption", label: "CAPTION", names: ["Lina"], isAdded: true },
    { input: "link", label: "LINK", names: ["Lina", "Karim"], isAdded: false },
  ]);
});

it("is empty while nobody was given anything", () => {
  expect(inputRows(inputs, [{ userId: "u1", inputs: [] }], people)).toEqual([]);
});
