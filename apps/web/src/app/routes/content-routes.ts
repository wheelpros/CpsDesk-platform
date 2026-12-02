import { createRoute } from "@tanstack/react-router";
import { z } from "zod";
import { ContentPage } from "@/features/content/content-page";
import { EditPostPage, NewPostPage } from "@/features/content/form/post-form-page";
import { POST_STEPS } from "@/features/content/form/model/post-steps";
import { appRoute } from "./app-route";

/* Content: staff and clients share the list; `open` is the post shown over it. */
export const contentRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/content",
  validateSearch: z.object({ open: z.uuid().optional().catch(undefined) }),
  component: ContentPage,
});

/** `step` keeps the form's step across a reload. */
const stepSearch = z.object({ step: z.enum(POST_STEPS).optional().catch(undefined) });

export const newPostRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/content/new",
  validateSearch: stepSearch,
  component: NewPostPage,
});

export const editPostRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/content/$id/edit",
  validateSearch: stepSearch,
  component: EditPostPage,
});
