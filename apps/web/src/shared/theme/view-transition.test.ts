import { afterEach, describe, expect, it, vi } from "vitest";
import { centreOf, revealRadius, runViewTransition } from "./view-transition";

type TestDocument = { startViewTransition?: unknown };

function preferReducedMotion(reduce: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes("reduce"),
  })) as unknown as typeof window.matchMedia;
}

describe("revealRadius", () => {
  const viewport = { width: 1000, height: 600 };

  it("reaches the opposite corner from a corner", () => {
    expect(revealRadius({ x: 0, y: 0 }, viewport)).toBeCloseTo(Math.hypot(1000, 600));
  });

  it("reaches the farthest corner from anywhere inside", () => {
    expect(revealRadius({ x: 900, y: 100 }, viewport)).toBeCloseTo(Math.hypot(900, 500));
    expect(revealRadius({ x: 500, y: 300 }, viewport)).toBeCloseTo(Math.hypot(500, 300));
  });
});

describe("centreOf", () => {
  it("takes the middle of the element's box", () => {
    const element = document.createElement("button");
    element.getBoundingClientRect = () => ({ left: 10, top: 20, width: 30, height: 40 }) as DOMRect;
    expect(centreOf(element)).toEqual({ x: 25, y: 40 });
  });
});

describe("runViewTransition", () => {
  const doc = document as unknown as TestDocument;

  afterEach(() => {
    delete doc.startViewTransition;
    document.documentElement.removeAttribute("style");
    delete document.documentElement.dataset.transition;
  });

  it("updates at once when the browser has no view transitions", () => {
    preferReducedMotion(false);
    const update = vi.fn();
    runViewTransition(update, { kind: "theme" });
    expect(update).toHaveBeenCalledOnce();
  });

  it("updates at once, without a transition, for reduced motion", () => {
    preferReducedMotion(true);
    const start = vi.fn();
    doc.startViewTransition = start;
    const update = vi.fn();
    runViewTransition(update, { kind: "theme", origin: { x: 1, y: 1 } });
    expect(update).toHaveBeenCalledOnce();
    expect(start).not.toHaveBeenCalled();
  });

  it("marks the kind and the reveal's origin, then clears the kind", async () => {
    preferReducedMotion(false);
    let finish!: () => void;
    const finished = new Promise<void>((resolve) => (finish = resolve));
    doc.startViewTransition = (update: () => void) => {
      update();
      return { finished };
    };
    const update = vi.fn();
    runViewTransition(update, { kind: "theme", origin: { x: 12, y: 34 } });

    const root = document.documentElement;
    expect(update).toHaveBeenCalledOnce();
    expect(root.dataset.transition).toBe("theme");
    expect(root.style.getPropertyValue("--vt-x")).toBe("12px");
    expect(root.style.getPropertyValue("--vt-y")).toBe("34px");
    expect(parseFloat(root.style.getPropertyValue("--vt-r"))).toBeGreaterThan(0);

    finish();
    await finished;
    await Promise.resolve();
    await Promise.resolve();
    expect(root.dataset.transition).toBeUndefined();
  });
});
