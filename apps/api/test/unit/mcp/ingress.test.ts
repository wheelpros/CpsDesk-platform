import { it, expect } from "vitest";
import { InFlight } from "../../../src/modules/mcp/limits/ingress";

it("protects portal headroom, leaves room for another agency and releases exactly once", () => {
  const slots = new InFlight();
  const tickets = Array.from({ length: 6 }, () => slots.take("one"));
  expect(tickets.every(Boolean)).toBe(true);
  expect(slots.take("one")).toBeUndefined();
  expect(slots.take("two")).toBeDefined();
  expect(slots.take("two")).toBeDefined();
  expect(slots.take("three")).toBeUndefined();
  tickets[0]?.();
  tickets[0]?.();
  expect(slots.take("one")).toBeDefined();
  expect(slots.take("two")).toBeUndefined();
});
