import i18n from "i18next";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { request, send } from "./api";

function lastHeaders(fetchMock: ReturnType<typeof vi.fn>): Record<string, string> {
  return fetchMock.mock.lastCall![1].headers;
}

describe("request", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("sends the reading language, and JSON only with a JSON body", async () => {
    await i18n.init({ lng: "ar", resources: {} });
    const fetchMock = vi.fn(async () => new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);

    await request(z.object({}), "/agency");
    expect(lastHeaders(fetchMock)).toEqual({ "accept-language": "ar" });

    await request(z.object({}), "/projects", send("POST", { title: "x" }));
    expect(lastHeaders(fetchMock)).toEqual({
      "accept-language": "ar",
      "content-type": "application/json",
    });
  });
});
