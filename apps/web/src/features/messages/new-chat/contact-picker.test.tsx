import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import i18n from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import "@/shared/i18n/i18n";
import { ContactPicker } from "./contact-picker";

it("announces loading beside the list, which may only hold options", () => {
  const root = document.createElement("div");
  root.innerHTML = renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <ContactPicker
        contacts={undefined}
        busy={false}
        onPick={() => undefined}
        onHit={() => undefined}
      />
    </QueryClientProvider>,
  );
  expect(root.querySelector("[role=status]")?.textContent).toBe(i18n.t("loading"));
  expect(root.querySelector("[role=listbox]")).not.toBeNull();
  expect(root.querySelector("[role=listbox] [role=status]")).toBeNull();
});
