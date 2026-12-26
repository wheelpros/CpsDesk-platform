import { afterEach, expect, it } from "vitest";
import { startClarity } from "./clarity";

const HIDDEN = { id: "abc123", showsText: false };

const scripts = () => [...document.querySelectorAll<HTMLScriptElement>("script")];

afterEach(() => {
  delete window.clarity;
  document.head.replaceChildren();
  document.body.replaceChildren();
  document.documentElement.removeAttribute("data-clarity-mask");
  document.documentElement.removeAttribute("data-clarity-unmask");
});

it("loads the site's project once, with the whole page masked", () => {
  startClarity(HIDDEN);
  startClarity(HIDDEN);
  expect(scripts().map((script) => script.src)).toEqual(["https://www.clarity.ms/tag/abc123"]);
  expect(document.documentElement.getAttribute("data-clarity-mask")).toBe("true");
});

it("shows the text only on a site that says so", () => {
  startClarity({ id: "abc123", showsText: true });
  expect(document.documentElement.hasAttribute("data-clarity-mask")).toBe(false);
  expect(document.documentElement.getAttribute("data-clarity-unmask")).toBe("true");
});

it("never reports a consent nobody gave", () => {
  startClarity(HIDDEN);
  expect(window.clarity?.q ?? []).toEqual([]);
});

it("keeps the address of a clicked link from Clarity, and the link working", () => {
  startClarity(HIDDEN);
  document.body.innerHTML = '<a href="mailto:sara@client.test"><span>Email</span></a>';
  const link = document.querySelector("a")!;
  let seen: string | undefined;
  document.addEventListener("click", () => (seen = link.href), { capture: true, once: true });
  link.addEventListener("click", (event) => event.preventDefault());

  link.querySelector("span")!.click();

  expect(seen).toBe("");
  expect(link.getAttribute("href")).toBe("mailto:sara@client.test");
});
