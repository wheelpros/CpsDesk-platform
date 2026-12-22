import type { AssignmentStatus } from "@cpsdesk/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { OwnEstimate } from "./own-estimate";

const offersEstimate = (status: AssignmentStatus, estimateMinutes: number | null) =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <OwnEstimate
        part={{ status, requireEstimate: false, estimateMinutes }}
        save={async () => undefined}
        refresh={async () => undefined}
      />
    </QueryClientProvider>,
  ).includes("<button");

it.each([null, 90])("offers the estimate (%s) only while the work is in progress", (minutes) => {
  expect(offersEstimate("todo", minutes)).toBe(false);
  expect(offersEstimate("in_progress", minutes)).toBe(true);
  expect(offersEstimate("done", minutes)).toBe(false);
});
