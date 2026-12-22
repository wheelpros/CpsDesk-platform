import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { StatusRing } from "./status-ring";

type Status = "todo" | "in_progress" | "done";

const parts = [
  { status: "todo", label: "To do", colour: "blue", count: 3 },
  { status: "in_progress", label: "In progress", colour: "orange", count: 7 },
  { status: "done", label: "Done", colour: "green", count: 0 },
] as const;

const host = document.createElement("div");
const onStatus = vi.fn<(status: Status | null) => void>();
let root: ReturnType<typeof createRoot>;

const render = (status: Status | null, shown: readonly (typeof parts)[number][] = parts) =>
  act(async () =>
    root.render(
      <StatusRing<Status>
        title="Tasks by status"
        parts={shown}
        unit="tasks"
        status={status}
        onStatus={onStatus}
      />,
    ),
  );
const buttons = () => [...host.querySelectorAll("button")];
const centre = () => host.querySelector("svg + span")!.textContent;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  onStatus.mockClear();
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

it("shows the total, then the picked status, and clears it when picked again", async () => {
  await render(null);
  expect(centre()).toBe("10tasks");
  await act(async () => buttons()[1]!.click());
  expect(onStatus).toHaveBeenLastCalledWith("in_progress");

  await render("in_progress");
  expect(centre()).toBe("7In progress");
  expect(buttons().map((button) => button.getAttribute("aria-pressed"))).toEqual([
    "false",
    "true",
    "false",
  ]);
  await act(async () => buttons()[1]!.click());
  expect(onStatus).toHaveBeenLastCalledWith(null);
});

it("keeps an empty status from being picked, but lets one already picked be cleared", async () => {
  await render(null);
  expect(buttons()[2]!.disabled).toBe(true);
  await render("done");
  expect(buttons()[2]!.disabled).toBe(false);
});

it("draws a plain track and a zero when there is nothing", async () => {
  await render(null, []);
  expect(host.querySelectorAll("circle")).toHaveLength(1);
  expect(centre()).toBe("0tasks");
});
