import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useDiscardGuard } from "./use-close-guard";

const go = vi.fn();
let root: Root;
let guard: (go: () => void) => void;

function Harness({ changed }: { changed: boolean }) {
  const discard = useDiscardGuard({ changed });
  guard = discard.guard;
  return discard.question;
}

const render = (changed: boolean) => act(async () => root.render(<Harness changed={changed} />));
const press = (index: number) =>
  act(async () =>
    document.querySelectorAll<HTMLElement>('[role="alertdialog"] button')[index]!.click(),
  );

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  root = createRoot(document.createElement("div"));
});

afterEach(async () => {
  await act(async () => root.unmount());
  go.mockReset();
  vi.unstubAllGlobals();
});

it("goes straight on when nothing would be lost", async () => {
  await render(false);
  await act(async () => guard(go));
  expect(go).toHaveBeenCalledOnce();
});

it("asks first, stays on Stay and goes on once the person agrees", async () => {
  await render(true);
  await act(async () => guard(go));
  await press(0);
  expect(go).not.toHaveBeenCalled();
  await act(async () => guard(go));
  await press(1);
  expect(go).toHaveBeenCalledOnce();
});
