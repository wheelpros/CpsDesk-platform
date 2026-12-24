import type { ApprovalState } from "@cpsdesk/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import i18n from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { applyLocale } from "@/shared/i18n/i18n";
import { StaffApproval } from "./staff-approval";

const approval = (canAsk: boolean, state: ApprovalState | null) =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <StaffApproval
        client={{ id: "client", name: "Northwind" }}
        subject={{ approval: state, rounds: [], waitingFor: null }}
        canAsk={canAsk}
        onAsk={vi.fn()}
        onWithdraw={vi.fn()}
        onChanged={vi.fn()}
      />
    </QueryClientProvider>,
  );

beforeAll(() => applyLocale("en"));

describe("the approval tab for staff", () => {
  it("shows the send and withdraw buttons only to those who may ask", () => {
    expect(approval(true, null)).toContain(i18n.t("approvals.ask"));
    expect(approval(false, null)).not.toContain(i18n.t("approvals.ask"));
    expect(approval(true, "pending")).toContain(i18n.t("approvals.withdraw"));
    expect(approval(false, "pending")).not.toContain(i18n.t("approvals.withdraw"));
  });
});
