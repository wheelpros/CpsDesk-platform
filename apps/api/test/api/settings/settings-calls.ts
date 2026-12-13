import { demoEmail } from "@cpsdesk/db";
import sharp from "sharp";
import { multipartFile } from "../support/multipart";
import { hostOf, originOf, type TestApp } from "../support/test-app";

/** A small PNG, as a browser would pick one. */
export const pngOf = (width = 60, height = 40) =>
  sharp({ create: { width, height, channels: 4, background: "#1b1e3a" } })
    .png()
    .toBuffer();

/** A multipart upload from a signed-in browser on acme. */
export async function uploadAs(
  testApp: TestApp,
  cookie: string,
  method: "POST" | "PUT",
  url: string,
  field: string,
  fields: Record<string, string> = {},
) {
  const file = { name: "picture.png", type: "image/png", content: await pngOf() };
  const { payload, contentType } = multipartFile(field, file, fields);
  return testApp.app.inject({
    method,
    url,
    payload,
    headers: {
      host: hostOf("acme"),
      origin: originOf("acme"),
      cookie,
      "content-type": contentType,
    },
  });
}

type Call = (cookie: string, method: "GET", url: string) => Promise<{ json: () => unknown }>;

/** The ids of acme's demo staff, one per role, found by their email. */
export async function demoStaffIds(call: Call, cookie: string): Promise<Record<string, string>> {
  const ids: Record<string, string> = {};
  for (const role of ["director", "admin", "super_admin", "account_manager"] as const) {
    const email = demoEmail(role, "acme");
    const page = (await call(cookie, "GET", `/api/settings/staff?search=${email}`)).json() as {
      items: { id: string }[];
    };
    ids[role] = page.items[0]!.id;
  }
  return ids;
}
