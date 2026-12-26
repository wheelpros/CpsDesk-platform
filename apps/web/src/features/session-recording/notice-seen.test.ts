import { beforeEach, expect, it } from "vitest";
import { markNoticeSeen, wasNoticeSeen } from "./notice-seen";

beforeEach(() => localStorage.clear());

it("shows the notice until it was closed in this browser", () => {
  expect(wasNoticeSeen()).toBe(false);
  markNoticeSeen();
  expect(wasNoticeSeen()).toBe(true);
});

it("doesn't take an answer to the earlier recording question for a closed notice", () => {
  localStorage.setItem("cpsdesk.session-recording", "allowed");
  expect(wasNoticeSeen()).toBe(false);
});
