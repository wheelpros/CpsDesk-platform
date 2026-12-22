import { describe, expect, it, vi } from "vitest";
import { askAfterSave, dontAsk } from "./ask-on-save";

describe("asking the client once something is saved", () => {
  it("asks only when it was ticked", async () => {
    const ask = vi.fn(async () => {});
    expect(await askAfterSave(dontAsk(), ask)).toBeNull();
    expect(ask).not.toHaveBeenCalled();
  });

  it("asks the person chosen, or the owner when nobody was", async () => {
    const ask = vi.fn(async () => {});
    const approver = { id: "p1", name: "Nora" };
    expect(await askAfterSave({ wanted: true, approver, note: " Look " }, ask)).toBe(true);
    expect(ask).toHaveBeenLastCalledWith({ note: "Look", memberId: "p1" });
    await askAfterSave({ ...dontAsk(), wanted: true }, ask);
    expect(ask).toHaveBeenLastCalledWith({ note: null, memberId: null });
  });

  it("says so when the ask failed, without undoing the save", async () => {
    const ask = () => Promise.reject(new Error("offline"));
    expect(await askAfterSave({ ...dontAsk(), wanted: true }, ask)).toBe(false);
  });
});
