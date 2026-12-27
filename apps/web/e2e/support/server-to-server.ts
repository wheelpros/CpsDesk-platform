import { createHash } from "node:crypto";
import type { APIRequestContext } from "@playwright/test";
import { expect } from "./fixtures";

const sha256 = (text: string) => createHash("sha256").update(text);

/** A key two test servers share. The same in every process, and good for nothing else. */
export const serverKey = (name: string) => sha256(`e2e ${name}`).digest("base64url");

/** What the server that takes the key is told. */
export const serverKeyHash = (name: string) => sha256(serverKey(name)).digest("hex");

/** Calls a site's API as another server does, by key. Node can't look names under .localhost up, so the site is named in the header. */
export async function callServer<T>(
  request: APIRequestContext,
  key: string,
  method: string,
  url: string,
  data?: object,
): Promise<T> {
  const { host, port, pathname } = new URL(url);
  const answer = await request.fetch(`http://localhost:${port}${pathname}`, {
    method,
    data,
    headers: { host, authorization: `Bearer ${serverKey(key)}` },
  });
  const text = await answer.text();
  expect(answer.ok(), `${method} ${pathname}: ${text}`).toBe(true);
  return (text ? JSON.parse(text) : null) as T;
}
