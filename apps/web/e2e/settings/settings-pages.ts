import { expect, type Page } from "../support/fixtures";
import { agencyUrl } from "../support/environment";
import type { Copy } from "./settings-copy";

/** Opens Settings, then one section from its tile, as a person would. */
export async function openSection(page: Page, m: Copy, tile: string) {
  await page.goto(agencyUrl(m.subdomain, "/settings"));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(m.settings);
  await page.getByRole("link", { name: new RegExp(`^${tile}`) }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(tile);
}

/** Calls the API as the signed-in Director, from the agency's own origin. */
export async function api<T>(page: Page, method: string, path: string, body?: object): Promise<T> {
  const reply = await page.evaluate(
    async ([method, path, body]) => {
      const res = await fetch(`/api${path}`, {
        method: method!,
        ...(body && { headers: { "content-type": "application/json" }, body }),
      });
      return { ok: res.ok, text: await res.text() };
    },
    [method, path, body ? JSON.stringify(body) : null],
  );
  expect(reply.ok, `${method} ${path}: ${reply.text}`).toBe(true);
  return (reply.text ? JSON.parse(reply.text) : null) as T;
}

export const emailFor = (name: string, subdomain: string) =>
  `${name.split(" ").join("-").toLowerCase()}@${subdomain}.test`;

/** Adds an invited Admin of a test's own, through the API. */
export async function inviteStaff(page: Page, subdomain: string, name: string) {
  const email = emailFor(name, subdomain);
  const { id } = await api<{ id: string }>(page, "POST", "/settings/staff", {
    name,
    email,
    role: "admin",
    departmentId: null,
    reportsToId: null,
  });
  return { id, name, email };
}

/** A unique word per run and project, so parallel runs never share a record. */
export const uniqueName = (prefix: string, project: string) =>
  `${prefix} ${project} ${Date.now().toString(36)}`;

export async function pngFile(page: Page) {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 160;
    canvas.height = 120;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#336699";
    context.fillRect(0, 0, 160, 120);
    return canvas.toDataURL("image/png").split(",")[1]!;
  });
  return { name: "slide.png", mimeType: "image/png", buffer: Buffer.from(base64, "base64") };
}
