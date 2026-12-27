import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import i18n from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { FormProvider, useForm } from "react-hook-form";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { dontAsk } from "@/features/approvals/ask-on-save";
import { applyLocale } from "@/shared/i18n/i18n";
import type { Standing } from "./model/schedule";
import { PublishStep } from "./publish-step";

vi.mock("@/shared/agency/agency-context", async (original) => ({
  ...(await original<typeof import("@/shared/agency/agency-context")>()),
  useAgencyToday: () => "2026-12-24",
}));

interface StepProps {
  askClientId: string | null;
  standing?: Standing;
}

function Step({ askClientId, standing = "draft" }: StepProps) {
  const form = useForm({ defaultValues: { date: "", time: "", ask: dontAsk() } });
  return (
    <QueryClientProvider client={new QueryClient()}>
      <FormProvider {...form}>
        <PublishStep
          copy="content.steps.publish"
          badge={null}
          askClientId={askClientId}
          approval={null}
          standing={standing}
        />
      </FormProvider>
    </QueryClientProvider>
  );
}

beforeAll(() => applyLocale("en"));

describe("the publish step", () => {
  it("offers to ask the client only when there is one the viewer may ask", () => {
    const label = i18n.t("approvals.askOnSave");
    expect(renderToStaticMarkup(<Step askClientId="client" />)).toContain(label);
    expect(renderToStaticMarkup(<Step askClientId={null} />)).not.toContain(label);
  });

  it.each([
    ["draft", "until you publish it"],
    ["scheduled", "still goes out on its date"],
    ["live", "stays visible to the client"],
  ] as const)("says what asking changes for something %s", (standing, words) => {
    const page = renderToStaticMarkup(<Step askClientId="client" standing={standing} />);
    expect(page).toContain(words);
  });
});
