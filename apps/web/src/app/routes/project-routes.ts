import { createRoute } from "@tanstack/react-router";
import { EditProjectPage, NewProjectPage } from "@/features/projects/form/project-form-page";
import { ProjectPage } from "@/features/projects/detail/project-page";
import { PhasePage } from "@/features/projects/phase/phase-page";
import { EditPhasePage, NewPhasePage } from "@/features/projects/phase-form/phase-form-page";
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

export const newPhaseRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$id/phases/new",
  component: NewPhasePage,
});

export const editPhaseRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$id/phases/$phaseId/edit",
  component: EditPhasePage,
});

export const phaseRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$id/phases/$phaseId",
  component: PhasePage,
});
