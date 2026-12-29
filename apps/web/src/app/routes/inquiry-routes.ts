import { createRoute } from "@tanstack/react-router";
import { LEAD_STATUSES } from "@cpsdesk/contracts";
import { z } from "zod";
import { INQUIRY_STEPS } from "@/features/inquiries/builder/model/inquiry-steps";
import { appRoute } from "./app-route";
import { lazyPage } from "./lazy-page";
import { rootRoute } from "./root-route";

/** `lead` opens a lead's sheet over the page, so an emailed link lands on it. */
const leadSearch = { lead: z.uuid().optional().catch(undefined) };

export const inquiriesRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/inquiries",
  validateSearch: z.object({
    tab: z.enum(["leads"]).optional().catch(undefined),
    /** The leads tab opens on this status, as the New leads figure asks. */
    status: z.enum(LEAD_STATUSES).optional().catch(undefined),
    ...leadSearch,
  }),
  component: lazyPage(() => import("@/features/inquiries/list/inquiries-page"), "InquiriesPage"),
});

export const inquiryRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/inquiries/$id",
  validateSearch: z.object(leadSearch),
  component: lazyPage(() => import("@/features/inquiries/details/inquiry-page"), "InquiryPage"),
});

/** `step` keeps the builder's step across a reload. */
const stepSearch = z.object({ step: z.enum(INQUIRY_STEPS).optional().catch(undefined) });

export const newInquiryRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/inquiries/new",
  validateSearch: stepSearch,
  component: lazyPage(
    () => import("@/features/inquiries/builder/inquiry-builder-page"),
    "NewInquiryPage",
  ),
});

export const editInquiryRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/inquiries/$id/edit",
  validateSearch: stepSearch,
  component: lazyPage(
    () => import("@/features/inquiries/builder/inquiry-builder-page"),
    "EditInquiryPage",
  ),
});

/** The link the office shares: no sign-in, on the agency's own address. */
export const publicInquiryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/i/$slug",
  component: lazyPage(
    () => import("@/features/inquiries/public/public-inquiry-page"),
    "PublicInquiryPage",
  ),
});
