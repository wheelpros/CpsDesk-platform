import { createRoute } from "@tanstack/react-router";
import { z } from "zod";
import { AnswerFormPage } from "@/features/forms/answer/answer-page";
import { EditFormPage, NewFormPage } from "@/features/forms/builder/form-builder-page";
import { FormsPage } from "@/features/forms/forms-page";
import { appRoute } from "./app-route";

/* Forms: staff and clients share the list; `open` is the form an email links staff to. */
export const formsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/forms",
  validateSearch: z.object({
    team: z.boolean().optional().catch(undefined),
    open: z.uuid().optional().catch(undefined),
  }),
  component: FormsPage,
});

/** `from` is the form whose questions are sent again. */
export const newFormRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/forms/new",
  validateSearch: z.object({ from: z.uuid().optional().catch(undefined) }),
  component: NewFormPage,
});

export const editFormRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/forms/$id/edit",
  component: EditFormPage,
});

export const answerFormRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/forms/$id/answer",
  component: AnswerFormPage,
});
