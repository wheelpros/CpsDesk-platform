import { afterEach, expect, it } from "vitest";
import { startClarity } from "./clarity";

const scripts = () => [...document.querySelectorAll<HTMLScriptElement>("script")];

afterEach(() => {
  delete window.clarity;
  document.head.replaceChildren();
  document.body.replaceChildren();
  document.documentElement.removeAttribute("data-clarity-mask");
});

it("loads the site's project once, with the whole page masked", () => {
  startClarity("abc123");
  startClarity("abc123");
  expect(scripts().map((script) => script.src)).toEqual(["https://www.clarity.ms/tag/abc123"]);
  expect(document.documentElement.getAttribute("data-clarity-mask")).toBe("true");
});

it("agrees to analytics and never to advertising", () => {
  startClarity("abc123");
  expect(window.clarity?.q).toEqual([
    ["consentv2", { ad_Storage: "denied", analytics_Storage: "granted" }],
  ]);
});

it("keeps the address of a clicked link from Clarity, and the link working", () => {
  startClarity("abc123");
  document.body.innerHTML = '<a href="mailto:sara@client.test"><span>Email</span></a>';
  const link = document.querySelector("a")!;
  let seen: string | undefined;
  document.addEventListener("click", () => (seen = link.href), { capture: true, once: true });
  link.addEventListener("click", (event) => event.preventDefault());

  link.querySelector("span")!.click();

  expect(seen).toBe("");
  expect(link.getAttribute("href")).toBe("mailto:sara@client.test");
});
