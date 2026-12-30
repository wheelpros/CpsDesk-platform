import { createRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { CONTRACT_STEPS } from "@/features/contracts/form/steps/contract-steps";
import { CONTRACT_PAGE_TABS } from "@/features/contracts/page/contract-page-tabs";
import { STARTER_KEYS } from "@/features/contracts/templates/starter-templates";
import { documentsSearchSchema } from "@/features/documents/documents-search";
import { appRoute } from "./app-route";
import { lazyPage } from "./lazy-page";
import { rootRoute } from "./root-route";

/** Files and Contracts, a tab each, for staff and clients. */
export const documentsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/documents",
  validateSearch: documentsSearchSchema,
  component: lazyPage(() => import("@/features/documents/documents-page"), "DocumentsPage"),
});

/** `client` and `template` are chosen before the form opens, on a profile or in the templates. */
export const newContractRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/documents/contracts/new",
  validateSearch: z.object({
    client: z.uuid().optional().catch(undefined),
    template: z
      .union([z.uuid(), z.enum(STARTER_KEYS)])
      .optional()
      .catch(undefined),
  }),
  component: lazyPage(
    () => import("@/features/contracts/form/pages/new-contract-page"),
    "NewContractPage",
  ),
});

export const contractRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/documents/contracts/$id",
  validateSearch: z.object({ tab: z.enum(CONTRACT_PAGE_TABS).optional().catch(undefined) }),
  component: lazyPage(() => import("@/features/contracts/page/contract-page"), "ContractPage"),
});

export const editContractRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/documents/contracts/$id/edit",
  validateSearch: z.object({ step: z.enum(CONTRACT_STEPS).optional().catch(undefined) }),
  component: lazyPage(
    () => import("@/features/contracts/form/pages/edit-contract-page"),
    "EditContractPage",
  ),
});

/** `from` names the starter template the new one begins as. */
export const newContractTemplateRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/documents/contracts/templates/new",
  validateSearch: z.object({ from: z.enum(STARTER_KEYS).optional().catch(undefined) }),
  component: lazyPage(
    () => import("@/features/contracts/templates/form/new-template-page"),
    "NewTemplatePage",
  ),
});

export const editContractTemplateRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/documents/contracts/templates/$id",
  component: lazyPage(
    () => import("@/features/contracts/templates/form/edit-template-page"),
    "EditTemplatePage",
  ),
});

/** What the page was called before; emails already sent still link to it. */
export const oldFilesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/files",
  beforeLoad: () => {
    throw redirect({ to: "/documents", replace: true });
  },
});
