import { createHmac } from "node:crypto";
import type { Browser, Page } from "@playwright/test";
import { agencyUrl, browseLikeAgencyVisitors, DEMO_PASSWORD, sessionFile } from "./environment";
import { expect } from "./fixtures";

/** The copy of the app that has two-step sign-in on; see playwright.config.ts. */
export function twoStepUrl(subdomain: string, path = "/") {
  const url = new URL(agencyUrl(subdomain, path));
  url.port = String(Number(url.port) + 10);
  return url.href;
}

export async function startSignIn(page: Page, subdomain: string, email: string, path = "/sign-in") {
  await page.goto(twoStepUrl(subdomain, path));
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(DEMO_PASSWORD);
  await page.locator("button[type=submit]").click();
  await expect(page).toHaveURL(/two-step/);
}

/** A page of the agency's Director, who signed in before two-step sign-in was asked for. */
export async function directorPage(browser: Browser, subdomain: string, use: object) {
  const context = await browser.newContext({ ...use, storageState: sessionFile(subdomain) });
  await browseLikeAgencyVisitors(context);
  return context.newPage();
}

/** Puts someone back to the start, whatever an earlier run left behind. */
export async function forgetTwoStep(
  director: Page,
  subdomain: string,
  list: string,
  email: string,
) {
  await director.goto(twoStepUrl(subdomain));
  const status = await director.evaluate(
    async ([url, address]) => {
      const page = await (await fetch(url!)).json();
      const people = page.items ?? page.people;
      const { id } = people.find((person: { email: string }) => person.email === address);
      return (await fetch(`/api/people/${id}/two-step/reset`, { method: "POST" })).status;
    },
    [list, email],
  );
  expect([204, 404]).toContain(status);
}

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** What an authenticator app shows for a key, some 30-second steps from now. */
export function appCode(key: string, stepsAhead = 0): string {
  const bits = [...key.replace(/\s/g, "")]
    .map((character) => ALPHABET.indexOf(character).toString(2).padStart(5, "0"))
    .join("");
  const secret = Buffer.from(bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2)));
  const step = Buffer.alloc(8);
  step.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000) + stepsAhead));
  const digest = createHmac("sha1", secret).update(step).digest();
  const number = digest.readUInt32BE(digest[19]! & 15) & 0x7fffffff;
  return String(number % 1_000_000).padStart(6, "0");
}
