import { createRoute } from "@tanstack/react-router";
import type { MenuPath } from "../shell/navigation";
import { appRoute } from "./app-route";
import { lazyPage, type PageFile } from "./lazy-page";

export const page = <P extends MenuPath, Name extends string>(
  path: P,
  load: PageFile<Name>,
  name: Name,
) => createRoute({ getParentRoute: () => appRoute, path, component: lazyPage(load, name) });
