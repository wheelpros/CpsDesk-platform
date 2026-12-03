import { createRoute } from "@tanstack/react-router";
import { z } from "zod";
import { EditProjectPage, NewProjectPage } from "@/features/projects/form/project-form-page";
import { ProjectPage } from "@/features/projects/detail/project-page";
import { PhasePage } from "@/features/projects/phase/phase-page";
import { PHASE_PAGE_TABS } from "@/features/projects/phase/phase-page-tabs";
import { EditPhasePage, NewPhasePage } from "@/features/projects/phase-form/phase-form-page";
import { PHASE_STEPS } from "@/features/projects/phase-form/model/phase-steps";
import { appRoute } from "./app-route";

/* Projects: staff and clients share these addresses; each page draws the viewer's own. */
export const newProjectRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/new",
  component: NewProjectPage,
});

export const editProjectRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$id/edit",
  component: EditProjectPage,
});

export const projectRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$id",
  component: ProjectPage,
});

/** `step` keeps the phase form's step across a reload. */
const phaseStepSearch = z.object({ step: z.enum(PHASE_STEPS).optional().catch(undefined) });

export const newPhaseRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$id/phases/new",
  validateSearch: phaseStepSearch,
  component: NewPhasePage,
});

export const editPhaseRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$id/phases/$phaseId/edit",
  validateSearch: phaseStepSearch,
  component: EditPhasePage,
});

/** `tab` keeps the phase page's tab across a reload. */
export const phaseRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$id/phases/$phaseId",
  validateSearch: z.object({ tab: z.enum(PHASE_PAGE_TABS).optional().catch(undefined) }),
  component: PhasePage,
});
