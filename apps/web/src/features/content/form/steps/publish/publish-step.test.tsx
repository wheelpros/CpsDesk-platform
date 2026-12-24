import type { ContentOptions } from "@cpsdesk/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import i18n from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { useForm } from "react-hook-form";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { applyLocale } from "@/shared/i18n/i18n";
import { emptyPost, type PostFormValues } from "../../model/post-form-schema";
import { PublishStep } from "./publish-step";

vi.mock("@/shared/agency/agency-context", async (original) => ({
  ...(await original<typeof import("@/shared/agency/agency-context")>()),
  useAgencyToday: () => "2026-12-24",
}));

function NewPost({ canAskApproval }: { canAskApproval: boolean }) {
  const form = useForm<PostFormValues>({ defaultValues: { ...emptyPost(), clientId: "client" } });
  const options: ContentOptions = {
    clients: [{ id: "client", name: "Northwind", canAskApproval }],
    can: { create: true, publish: true },
  };
  return (
    <QueryClientProvider client={new QueryClient()}>
      <PublishStep form={form} options={options} />
    </QueryClientProvider>
  );
}

beforeAll(() => applyLocale("en"));

describe("the publish step of a new post", () => {
  it("offers to ask the client only when the API allows it, even to a publisher", () => {
    const label = i18n.t("approvals.askOnSave");
    expect(renderToStaticMarkup(<NewPost canAskApproval />)).toContain(label);
    expect(renderToStaticMarkup(<NewPost canAskApproval={false} />)).not.toContain(label);
  });
});
