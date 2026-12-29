import { createRoute } from "@tanstack/react-router";
import type { MenuPath } from "../shell/navigation";
import { appRoute } from "./app-route";

export function page<P extends MenuPath>(path: P, component: () => React.ReactNode) {
  return createRoute({ getParentRoute: () => appRoute, path, component });
}
