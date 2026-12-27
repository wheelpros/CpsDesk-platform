import type { DemoLink, DemoRequest } from "@cpsdesk/contracts";
import { DemoSummary } from "../../demos/demo-status";
import { RequestStatusMark } from "../request-status-mark";

/** How far the desk is, and how the demo they were sent is doing. */
export function RequestStanding({ request, demo }: { request: DemoRequest; demo?: DemoLink }) {
  return (
    <div className="grid gap-0.5">
      <RequestStatusMark status={request.status} />
      {demo && (
        <span className="ps-4.5 text-xs text-ink-muted">
          <DemoSummary demo={demo} />
        </span>
      )}
    </div>
  );
}
