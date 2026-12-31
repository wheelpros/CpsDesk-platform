import type { NotificationItem } from "@cpsdesk/contracts";
import { linkOptions } from "@tanstack/react-router";

type Side = "staff" | "client";

const param = (item: NotificationItem, key: string): string => String(item.params[key] ?? "");

function formLink(item: NotificationItem, side: Side) {
  const id = item.target.id;
  return side === "client"
    ? linkOptions({ to: "/forms/$id/answer", params: { id } })
    : linkOptions({ to: "/forms", search: { open: id } });
}

/** Where a notice leads; null once its target is gone, or when the reader can't open it. */
export function noticeLink(item: NotificationItem, side: Side, opensClients: boolean) {
  if (item.gone) return null;
  const id = item.target.id;
  switch (item.target.type) {
    case "team_form":
      return linkOptions({ to: "/forms", search: { team: true, open: id } });
    case "form":
      return formLink(item, side);
    case "meeting":
      return side === "client"
        ? linkOptions({ to: "/", search: { meeting: id } })
        : linkOptions({ to: "/appointments", search: { meeting: id } });
    case "post":
      return linkOptions({ to: "/content/$id", params: { id } });
    case "project":
      return linkOptions({ to: "/projects/$id", params: { id } });
    case "phase":
      return linkOptions({
        to: "/projects/$id/phases/$phaseId",
        params: { id: param(item, "projectId"), phaseId: id },
      });
    case "files":
      return linkOptions({ to: "/documents" });
    case "contract":
      return linkOptions({ to: "/documents/contracts/$id", params: { id } });
    case "lead":
      return linkOptions({
        to: "/inquiries/$id",
        params: { id: param(item, "inquiryId") },
        search: { lead: id },
      });
    case "client":
      // Someone can work on a client without being allowed into its profile.
      return opensClients ? linkOptions({ to: "/clients/$id", params: { id } }) : null;
    case "sign_up":
      return linkOptions({ to: "/clients/sign-ups/$id", params: { id } });
    case "report":
      return linkOptions({ to: "/activity-reports/$id", params: { id } });
    case "announcement":
      return linkOptions({ to: "/notifications", search: { announcement: id } });
  }
}

export type NoticeLink = NonNullable<ReturnType<typeof noticeLink>>;
