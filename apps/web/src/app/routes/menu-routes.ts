import { createRoute } from "@tanstack/react-router";
import type { MenuPath } from "../shell/navigation";
import { appRoute } from "./app-route";

/** Menu pages not rebuilt yet, staff and client alike. */
export const COMING_SOON = [
  "/content",
  "/inquiries",
  "/messages",
  "/notifications",
  "/tracking",
  "/activity-reports",
  "/help",
] as const satisfies readonly MenuPath[];

export function page<P extends MenuPath>(path: P, component: () => React.ReactNode) {
  return createRoute({ getParentRoute: () => appRoute, path, component });
}
