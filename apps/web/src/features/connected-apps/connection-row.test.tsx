import { LOCALES } from "@cpsdesk/contracts";
import i18n from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyLocale } from "@/shared/i18n/i18n";
import { ConnectionRow } from "./connection-row";

const row = (expiresAt: string) => {
  const root = document.createElement("div");
  root.innerHTML = renderToStaticMarkup(
    <ConnectionRow
      connection={{
        id: "00000000-0000-4000-8000-000000000001",
        applicationId: "cpsdesk-chatgpt",
        applicationName: "ChatGPT",
        capabilities: ["whoami"],
        lastUsedAt: null,
        connectedAt: "2026-12-01T09:00:00.000Z",
        expiresAt,
      }}
      onDisconnect={() => undefined}
    />,
  );
  return root.textContent;
};

describe("a connection that stopped working", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-16T09:00:00.000Z") });
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  afterAll(() => applyLocale("en"));

  it.each(LOCALES)("asks to be reconnected in %s, and a working one doesn't", async (locale) => {
    await applyLocale(locale);
    const label = i18n.t("connectedApps.needsReconnecting");
    expect(row("2026-12-15T09:00:00.000Z")).toContain(label);
    expect(row("2026-12-17T09:00:00.000Z")).not.toContain(label);
  });
});
