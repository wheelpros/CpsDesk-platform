import type { ReportOptions } from "@cpsdesk/contracts";
import { Link, linkOptions } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { buttonVariants } from "@/shared/ui/button";
import type { ReportTab } from "./reports-search";

const ACTIONS = {
  mine: {
    right: "createOwn",
    label: "reports.create",
    link: linkOptions({ to: "/activity-reports/new" }),
  },
  team: {
    right: "request",
    label: "reports.request",
    link: linkOptions({ to: "/activity-reports/request" }),
  },
  templates: {
    right: "manageTemplates",
    label: "reports.templates.new",
    link: linkOptions({ to: "/activity-reports/templates/new" }),
  },
} as const;

interface NewReportLinkProps {
  tab: ReportTab;
  can: ReportOptions["can"];
  variant?: "primary" | "secondary";
}

/** What each tab makes: a report of one's own, a request, or a template. */
export function NewReportLink({ tab, can, variant }: NewReportLinkProps) {
  const { t } = useTranslation();
  const { right, label, link } = ACTIONS[tab];
  if (!can[right]) return null;
  return (
    <Link {...link} className={buttonVariants({ variant })}>
      <Plus aria-hidden />
      {t(label)}
    </Link>
  );
}
