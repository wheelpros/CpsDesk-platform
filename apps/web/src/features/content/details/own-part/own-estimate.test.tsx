import type { ContentWorkStatus } from "@cpsdesk/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { OwnEstimate } from "./own-estimate";

const offersEstimate = (status: ContentWorkStatus, estimateMinutes: number | null) =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <OwnEstimate
        postId="post"
        part={{
          id: "me",
          name: "Me",
          photoUrl: null,
          role: "admin",
          active: true,
          status,
          requireEstimate: false,
          estimateMinutes,
          assignmentNote: null,
          workNote: null,
        }}
      />
    </QueryClientProvider>,
  ).includes("<button");

it.each([null, 90])("offers the estimate (%s) only while the work is in progress", (minutes) => {
  expect(offersEstimate("todo", minutes)).toBe(false);
  expect(offersEstimate("in_progress", minutes)).toBe(true);
  expect(offersEstimate("done", minutes)).toBe(false);
});
