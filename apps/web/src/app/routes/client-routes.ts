import { createRoute } from "@tanstack/react-router";
import { ClientProfilePage } from "@/features/clients/profile/client-profile-page";
import { SignUpRequestPage } from "@/features/clients/sign-up/sign-up-request-page";
import { appRoute } from "./app-route";

/** Pages under a menu page: the menu item stays highlighted, and opening them needs the same permission. */
export const signUpRequestRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/clients/sign-ups/$id",
  component: SignUpRequestPage,
});

export const clientProfileRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/clients/$id",
  component: ClientProfilePage,
});
