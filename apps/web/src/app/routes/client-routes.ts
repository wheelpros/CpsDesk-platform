import { createRoute } from "@tanstack/react-router";
import { appRoute } from "./app-route";
import { lazyPage } from "./lazy-page";

/** Pages under a menu page: the menu item stays highlighted, and opening them needs the same permission. */
export const signUpRequestRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/clients/sign-ups/$id",
  component: lazyPage(
    () => import("@/features/clients/sign-up/sign-up-request-page"),
    "SignUpRequestPage",
  ),
});

export const clientProfileRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/clients/$id",
  component: lazyPage(
    () => import("@/features/clients/profile/client-profile-page"),
    "ClientProfilePage",
  ),
});
