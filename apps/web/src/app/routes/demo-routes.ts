import { createRoute, redirect } from "@tanstack/react-router";
import { DemoEntryPage } from "@/features/demo/visitor/demo-closed";
import { enterDemo } from "@/features/demo/visitor/enter-demo";
import { OpenDemoPage } from "@/features/demo/visitor/open-demo-page";
import { rootRoute } from "./root-route";

/** A visitor's personal link, on the main demo's address. */
export const openDemoRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/try/$code",
  component: OpenDemoPage,
});

/** Where that link brings them: their own demo's address, which signs them in. */
export const enterDemoRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/demo",
  loader: async ({ context, location }) => {
    if (await enterDemo(context.queryClient, location.hash))
      throw redirect({ to: "/", replace: true });
  },
  component: DemoEntryPage,
});
