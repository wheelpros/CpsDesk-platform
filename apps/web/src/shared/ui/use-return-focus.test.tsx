import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ConfirmDialog } from "./confirm-dialog";
import { SheetDialog } from "./sheet-dialog";

const close = vi.fn();
const POPUPS = {
  "a pop-up": (
    <SheetDialog title="Edit" onClose={close}>
      <input aria-label="Title" />
    </SheetDialog>
  ),
  "a confirmation": (
    <ConfirmDialog
      open
      title="Delete"
      description="For good."
      confirmLabel="Delete"
      cancelLabel="Cancel"
      onOpenChange={close}
      onConfirm={close}
    />
  ),
};

const opener = document.createElement("button");

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  document.body.append(opener);
  opener.focus();
});

afterEach(() => {
  opener.remove();
  vi.unstubAllGlobals();
});

it.each(Object.entries(POPUPS))("%s gives focus back to what opened it", async (_, popup) => {
  const root = createRoot(document.createElement("div"));
  await act(async () => root.render(popup));
  expect(document.activeElement).not.toBe(opener);

  await act(async () => root.render(null));
  await vi.waitFor(() => expect(document.activeElement).toBe(opener));
  await act(async () => root.unmount());
});
