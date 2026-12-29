import { createRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { POST_STEPS } from "@/features/content/form/model/post-steps";
import { POST_PAGE_TABS } from "@/features/content/details/page/post-page-tabs";
import { appRoute } from "./app-route";
import { lazyPage } from "./lazy-page";

/* Content: staff and clients share the list. `open` is the old address of a post, shown over the list. */
export const contentRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/content",
  validateSearch: z.object({ open: z.uuid().optional().catch(undefined) }),
  beforeLoad: ({ search }) => {
    if (search.open) throw redirect({ to: "/content/$id", params: { id: search.open } });
  },
  component: lazyPage(() => import("@/features/content/content-page"), "ContentPage"),
});

/** One post; `tab` keeps the chosen tab across a reload. */
export const postRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/content/$id",
  validateSearch: z.object({ tab: z.enum(POST_PAGE_TABS).optional().catch(undefined) }),
  component: lazyPage(() => import("@/features/content/details/page/post-page"), "PostPage"),
});

/** `step` keeps the form's step across a reload. */
const stepSearch = z.object({ step: z.enum(POST_STEPS).optional().catch(undefined) });

export const newPostRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/content/new",
  validateSearch: stepSearch,
  component: lazyPage(() => import("@/features/content/form/post-form-page"), "NewPostPage"),
});

export const editPostRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/content/$id/edit",
  validateSearch: stepSearch,
  component: lazyPage(() => import("@/features/content/form/post-form-page"), "EditPostPage"),
});
