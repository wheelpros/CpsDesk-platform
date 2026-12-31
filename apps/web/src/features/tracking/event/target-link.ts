import type { AuditEvent } from "@cpsdesk/contracts";
import { linkOptions } from "@tanstack/react-router";

/**
 * Where an event's record opens, while it still exists. Phases, people and
 * other records without a page of their own stay plain text.
 */
export function targetLink(target: AuditEvent["target"]) {
  const { type, id, exists } = target;
  if (!exists || !id) return null;
  switch (type) {
    case "client_account":
      return linkOptions({ to: "/clients/$id", params: { id } });
    case "sign_up_request":
      return linkOptions({ to: "/clients/sign-ups/$id", params: { id } });
    case "project":
      return linkOptions({ to: "/projects/$id", params: { id } });
    case "content_post":
      return linkOptions({ to: "/content/$id", params: { id }, search: {} });
    case "form":
      return linkOptions({ to: "/forms", search: { open: id } });
    case "inquiry":
      return linkOptions({ to: "/inquiries/$id", params: { id }, search: {} });
    case "inquiry_lead":
      return linkOptions({ to: "/inquiries", search: { tab: "leads", lead: id } });
    case "meeting":
      return linkOptions({ to: "/appointments", search: { meeting: id } });
    case "booking_request":
      return linkOptions({ to: "/appointments" });
    case "library_file":
    case "library_folder":
      return linkOptions({ to: "/documents" });
    case "contract":
      return linkOptions({ to: "/documents/contracts/$id", params: { id } });
    case "activity_report":
      return linkOptions({ to: "/activity-reports/$id", params: { id } });
    case "announcement":
      return linkOptions({ to: "/notifications", search: { announcement: id } });
    default:
      return null;
  }
}
