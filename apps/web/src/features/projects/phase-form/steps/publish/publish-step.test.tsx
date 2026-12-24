import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import i18n from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { useForm } from "react-hook-form";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { applyLocale } from "@/shared/i18n/i18n";
import { emptyPhase, type PhaseFormValues } from "../../model/phase-form-schema";
import { PublishStep } from "./publish-step";

vi.mock("@/shared/agency/agency-context", async (original) => ({
  ...(await original<typeof import("@/shared/agency/agency-context")>()),
  useAgencyToday: () => "2026-12-24",
}));

function NewPhase({ canAsk }: { canAsk: boolean }) {
  const form = useForm<PhaseFormValues>({ defaultValues: emptyPhase() });
  return (
    <QueryClientProvider client={new QueryClient()}>
      <PublishStep form={form} clientId="client" canAsk={canAsk} onDelete={vi.fn()} />
    </QueryClientProvider>
  );
}

beforeAll(() => applyLocale("en"));

describe("the publish step of a phase", () => {
  it("offers to ask the client only to those who may", () => {
    const label = i18n.t("approvals.askOnSave");
    expect(renderToStaticMarkup(<NewPhase canAsk />)).toContain(label);
    expect(renderToStaticMarkup(<NewPhase canAsk={false} />)).not.toContain(label);
  });
});
