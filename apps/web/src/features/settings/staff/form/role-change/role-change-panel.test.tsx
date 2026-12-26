import type { StaffMember, StaffRoleChange } from "@cpsdesk/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import i18n from "i18next";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@/shared/i18n/i18n";
import { staffApi } from "../../staff-api";
import { RoleChangePanel } from "./role-change-panel";
import { useRoleChange, type RoleChange } from "./use-role-change";

const person = { id: "lina", name: "Lina", role: "admin" } as StaffMember;
const EFFECT: StaffRoleChange = {
  clients: [{ id: "northwind", name: "Northwind" }],
  conflicts: [
    { client: { id: "northwind", name: "Northwind" }, manager: { id: "sara", name: "Sara" } },
  ],
  leftWithout: [],
  gains: ["clients.edit"],
  loses: [],
  exceptions: [{ permission: "projects.view_all", allowed: true }],
};

let root: Root;
let change: RoleChange;
const host = document.createElement("div");

function Harness() {
  change = useRoleChange(person, "account_manager");
  return <RoleChangePanel person={person} change={change} />;
}

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.spyOn(staffApi, "roleChange").mockResolvedValue(EFFECT);
  document.body.append(host);
  root = createRoot(host);
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <Harness />
      </QueryClientProvider>,
    ),
  );
  await vi.waitFor(() => expect(host.querySelector("fieldset")).not.toBeNull());
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("what a new role changes", () => {
  it("holds the save until every client's Account Manager is chosen", async () => {
    let settled = true;
    await act(async () => {
      settled = change.isSettled();
    });
    expect(settled).toBe(false);
    expect(host.querySelector('[role="alert"]')!.textContent).toBe(
      i18n.t("settings.staffChanges.roleChange.chooseFirst"),
    );

    await act(async () => host.querySelector<HTMLInputElement>('input[value="new"]')!.click());
    expect(change.isSettled()).toBe(true);
    expect(change.answers.managerChoices).toEqual([{ clientId: "northwind", keep: "new" }]);
    expect(host.querySelector('[role="alert"]')).toBeNull();
  });

  it("keeps their own exceptions unless asked to clear them", async () => {
    expect(change.answers.clearExceptions).toBe(false);
    await act(async () => host.querySelector<HTMLElement>('[role="checkbox"]')!.click());
    expect(change.answers.clearExceptions).toBe(true);
  });
});
