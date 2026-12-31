import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { printAs } from "./print-as";

const print = vi.fn();
const fontsReady = () => Promise.resolve();

beforeEach(() => {
  document.title = "Contracts · Acme";
  vi.stubGlobal("print", print);
  Object.defineProperty(document, "fonts", { configurable: true, value: { ready: fontsReady() } });
});

afterEach(() => {
  print.mockReset();
  vi.unstubAllGlobals();
});

it("names the saved PDF after the contract, then gives the page its title back", async () => {
  const onClosed = vi.fn();
  print.mockImplementation(() => expect(document.title).toBe("CON-003 Website"));
  printAs("CON-003 Website", onClosed);
  await fontsReady();
  expect(print).toHaveBeenCalledOnce();
  window.dispatchEvent(new Event("afterprint"));
  expect(document.title).toBe("Contracts · Acme");
  expect(onClosed).toHaveBeenCalledOnce();
});

it("prints nothing once it was called off", async () => {
  const onClosed = vi.fn();
  printAs("CON-003 Website", onClosed)();
  await fontsReady();
  expect(print).not.toHaveBeenCalled();
  window.dispatchEvent(new Event("afterprint"));
  expect(onClosed).not.toHaveBeenCalled();
});
