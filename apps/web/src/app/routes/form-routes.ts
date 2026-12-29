import { createRoute } from "@tanstack/react-router";
import { z } from "zod";
import { appRoute } from "./app-route";
import { lazyPage } from "./lazy-page";

/* Forms: staff and clients share the list; `open` is the form an email links staff to. */
export const formsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/forms",
  validateSearch: z.object({
    team: z.boolean().optional().catch(undefined),
    open: z.uuid().optional().catch(undefined),
  }),
  component: lazyPage(() => import("@/features/forms/forms-page"), "FormsPage"),
});

/** `from` is the form whose questions are sent again. */
export const newFormRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/forms/new",
  validateSearch: z.object({ from: z.uuid().optional().catch(undefined) }),
  component: lazyPage(() => import("@/features/forms/builder/form-builder-page"), "NewFormPage"),
});

export const editFormRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/forms/$id/edit",
  component: lazyPage(() => import("@/features/forms/builder/form-builder-page"), "EditFormPage"),
});

export const answerFormRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/forms/$id/answer",
  component: lazyPage(() => import("@/features/forms/answer/answer-page"), "AnswerFormPage"),
});
