import { lazyRouteComponent } from "@tanstack/react-router";
import type { ComponentType } from "react";

/** The file a page is in, by the page's name there. */
export type PageFile<Name extends string> = () => Promise<Record<Name, ComponentType>>;

/**
 * A page that is downloaded when it is first opened, and not before: a file an
 * older release had reloads the tab (reload-after-release.ts), which must not
 * happen to someone only pointing at a link. A failed download gets an error of
 * our own: for the browser's one the router reloads even offline, which trades
 * the app for a blank page.
 */
export const lazyPage = <Name extends string>(load: PageFile<Name>, name: Name) =>
  lazyRouteComponent(
    () =>
      load().catch((cause: unknown) => {
        throw new Error("This page could not be downloaded", { cause });
      }),
    name,
  );
