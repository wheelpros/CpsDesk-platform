import type { TwoStepMethod } from "@cpsdesk/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import i18n from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { applyLocale } from "@/shared/i18n/i18n";
import { SetupStep } from "./setup-step";

const setup = (choices: TwoStepMethod[]) =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <SetupStep
        state={{ step: "setup", method: null, choices, email: "sales@example.com" }}
        onDone={vi.fn()}
      />
    </QueryClientProvider>,
  );

beforeAll(() => applyLocale("en"));

describe("setting two-step sign-in up", () => {
  it("starts with the emailed code where that is the only way", () => {
    const page = setup(["email"]);
    expect(page).toContain(i18n.t("twoStep.sendCode"));
    expect(page).not.toContain(i18n.t("twoStep.choose"));
  });

  it("starts with the app where that comes first", () => {
    expect(setup(["app", "email"])).not.toContain(i18n.t("twoStep.sendCode"));
    expect(setup(["app"])).not.toContain(i18n.t("twoStep.sendCode"));
  });
});
