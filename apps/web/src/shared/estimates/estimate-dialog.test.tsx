import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { EstimateDialog } from "./estimate-dialog";

async function openDialog(current: number | null) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const root = createRoot(document.createElement("div"));
  const submit = vi.fn();
  await act(async () => {
    root.render(
      <EstimateDialog
        title="Change your estimate"
        action="Save estimate"
        current={current}
        pending={false}
        close={vi.fn()}
        restoreFocus={vi.fn()}
        submit={submit}
      />,
    );
  });
  const dialog = document.querySelector('[role="dialog"]')!;
  const values = () => [...dialog.querySelectorAll("input")].map((input) => input.value);
  const save = () =>
    act(async () => dialog.querySelector<HTMLButtonElement>('button[type="submit"]')!.click());
  const close = () => act(async () => root.unmount());
  return { values, save, submit, close };
}

it("opens with the current estimate and saves it as minutes", async () => {
  const dialog = await openDialog(150);
  expect(dialog.values()).toEqual(["2", "30"]);
  await dialog.save();
  expect(dialog.submit).toHaveBeenCalledWith(150);
  await dialog.close();
});

it("opens empty without an estimate and refuses to save nothing", async () => {
  const dialog = await openDialog(null);
  expect(dialog.values()).toEqual(["", ""]);
  await dialog.save();
  expect(dialog.submit).not.toHaveBeenCalled();
  await dialog.close();
});
