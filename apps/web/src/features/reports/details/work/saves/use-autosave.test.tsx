import type { ActivityReport } from "@cpsdesk/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { useAutosave } from "./use-autosave";
import { useReportSaves } from "./use-report-saves";

vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

const settled = (check: () => void) => act(() => vi.waitFor(check));
const report = { id: "r1" } as ActivityReport;

/** The two hooks in a bare component, with what they return kept up to date. */
async function renderAutosave(send: (value: { outcome: string }) => Promise<ActivityReport>) {
  const hook = {} as { current: ReturnType<typeof useBoth> };
  function useBoth() {
    const saves = useReportSaves("r1");
    return { saves, part: useAutosave({ saves, part: "a1", saved: { outcome: "" }, send }) };
  }
  function Probe() {
    hook.current = useBoth();
    return null;
  }
  const root = createRoot(document.createElement("div"));
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <Probe />
      </QueryClientProvider>,
    ),
  );
  return hook;
}

describe("saving a report as it is filled in", () => {
  it("saves what was typed once the field is left, and only when it changed", async () => {
    const send = vi.fn().mockResolvedValue(report);
    const hook = await renderAutosave(send);
    await act(async () => hook.current.part.change({ outcome: "Two replied" }));
    expect(send).not.toHaveBeenCalled();
    expect(hook.current.saves.hasUnsaved()).toBe(true);

    await act(async () => hook.current.part.commit());
    await settled(() => expect(hook.current.saves.state).toBe("saved"));
    expect(send).toHaveBeenCalledWith({ outcome: "Two replied" });
    expect(hook.current.saves.hasUnsaved()).toBe(false);

    await act(async () => hook.current.part.commit());
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("keeps a failed save, and clears it once trying again works", async () => {
    const send = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(report);
    const hook = await renderAutosave(send);
    await act(async () => hook.current.part.choose({ outcome: "Done" }));
    await settled(() => expect(hook.current.saves.state).toBe("failed"));
    expect(hook.current.saves.hasFailed()).toBe(true);
    expect(hook.current.saves.hasUnsaved()).toBe(true);

    await act(async () => hook.current.saves.retry());
    await settled(() => expect(hook.current.saves.state).toBe("saved"));
    expect(hook.current.saves.hasFailed()).toBe(false);
    expect(send).toHaveBeenLastCalledWith({ outcome: "Done" });
  });
});
