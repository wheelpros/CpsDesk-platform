import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { ConfirmDialog } from "./confirm-dialog";
import { FormAlert } from "./form-alert";

it("keeps a typed confirmation open for an inline failure and a retry", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const root = createRoot(document.createElement("div"));
  const confirm = vi.fn();
  const changeOpen = vi.fn();
  const render = (pending: boolean, error?: string) =>
    act(async () => {
      root.render(
        <ConfirmDialog
          open
          title="Remove project"
          description="This change is permanent."
          word="DELETE"
          wordLabel="Type DELETE"
          confirmLabel="Remove"
          cancelLabel="Cancel"
          onOpenChange={changeOpen}
          onConfirm={confirm}
          pending={pending}
        >
          {error && <FormAlert variant="inline">{error}</FormAlert>}
        </ConfirmDialog>,
      );
    });

  try {
    await render(false);
    const dialog = document.querySelector('[role="alertdialog"]')!;
    const input = dialog.querySelector("input")!;
    const [cancel, remove] = dialog.querySelectorAll("button");
    expect(remove!.disabled).toBe(true);
    expect(input.dir).toBe("ltr");

    const type = async (value: string) => {
      // Use the native setter so React sees the same change as a browser input event.
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      await act(async () => {
        setter.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    };
    await type("delete");
    expect(remove!.disabled).toBe(true);
    await type("DELETE");
    expect(remove!.disabled).toBe(false);
    await act(async () => remove!.click());
    expect(confirm).toHaveBeenCalledTimes(1);

    await render(true);
    expect(remove!.disabled).toBe(true);
    expect(remove!.getAttribute("aria-busy")).toBe("true");
    expect(cancel!.disabled).toBe(true);

    await render(false, "Please retry");
    expect(dialog.querySelector('[role="alert"]')?.textContent).toBe("Please retry");
    expect(input.value).toBe("DELETE");
    expect(cancel!.disabled).toBe(false);
    await act(async () => remove!.click());
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(changeOpen).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
