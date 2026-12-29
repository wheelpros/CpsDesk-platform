import { createRoute } from "@tanstack/react-router";
import { z } from "zod";
import { PHASE_PAGE_TABS } from "@/features/projects/phase/phase-page-tabs";
import { PHASE_STEPS } from "@/features/projects/phase-form/model/phase-steps";
import { appRoute } from "./app-route";
import { lazyPage } from "./lazy-page";

/* Projects: staff and clients share these addresses; each page draws the viewer's own. */
export const newProjectRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/new",
  component: lazyPage(() => import("@/features/projects/form/project-form-page"), "NewProjectPage"),
});

export const editProjectRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$id/edit",
  component: lazyPage(
    () => import("@/features/projects/form/project-form-page"),
    "EditProjectPage",
  ),
});

export const projectRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$id",
  component: lazyPage(() => import("@/features/projects/detail/project-page"), "ProjectPage"),
});

/** `step` keeps the phase form's step across a reload. */
const phaseStepSearch = z.object({ step: z.enum(PHASE_STEPS).optional().catch(undefined) });

export const newPhaseRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$id/phases/new",
  validateSearch: phaseStepSearch,
  component: lazyPage(
    () => import("@/features/projects/phase-form/phase-form-page"),
    "NewPhasePage",
  ),
});

export const editPhaseRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$id/phases/$phaseId/edit",
  validateSearch: phaseStepSearch,
  component: lazyPage(
    () => import("@/features/projects/phase-form/phase-form-page"),
    "EditPhasePage",
  ),
});

/** `tab` keeps the phase page's tab across a reload. */
export const phaseRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$id/phases/$phaseId",
  validateSearch: z.object({ tab: z.enum(PHASE_PAGE_TABS).optional().catch(undefined) }),
  component: lazyPage(() => import("@/features/projects/phase/phase-page"), "PhasePage"),
});
