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

it("goes back to a menu's button, since the menu itself is gone", async () => {
  opener.id = "row-menu";
  const menu = document.createElement("div");
  menu.innerHTML =
    '<div role="menu" aria-labelledby="row-menu"><button role="menuitem">Edit</button></div>';
  document.body.append(menu);
  menu.querySelector("button")!.focus();

  const root = createRoot(document.createElement("div"));
  await act(async () => root.render(POPUPS["a pop-up"]));
  menu.remove();
  await act(async () => root.render(null));
  await vi.waitFor(() => expect(document.activeElement).toBe(opener));
  await act(async () => root.unmount());
});

it("goes to the page when what opened it was removed meanwhile", async () => {
  const main = document.createElement("main");
  main.id = "main-content";
  main.tabIndex = -1;
  document.body.append(main);

  const root = createRoot(document.createElement("div"));
  await act(async () => root.render(POPUPS["a confirmation"]));
  opener.remove();
  await act(async () => root.render(null));
  await vi.waitFor(() => expect(document.activeElement).toBe(main));
  await act(async () => root.unmount());
  main.remove();
});

it("leaves focus with the window's opener when its question closes with it", async () => {
  const main = document.createElement("main");
  main.id = "main-content";
  main.tabIndex = -1;
  document.body.append(main);

  const window = (asking: boolean) => (
    <SheetDialog title="Edit" onClose={close}>
      <button>Cancel</button>
      {asking && POPUPS["a confirmation"]}
    </SheetDialog>
  );
  const root = createRoot(document.createElement("div"));
  await act(async () => root.render(window(false)));
  await act(async () => root.render(window(true)));
  await act(async () => root.render(null));
  await act(async () => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(document.activeElement).toBe(opener);
  await act(async () => root.unmount());
  main.remove();
});
