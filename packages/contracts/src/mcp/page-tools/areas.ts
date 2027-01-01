import { assignedInputChanges, assignedInputReads } from "./assigned-inputs";
import { clientChanges, clientReads } from "./clients";
import { contentChanges } from "./content";
import { dashboardReads } from "./dashboard";
import { projectChanges } from "./projects";
import { formChanges } from "./forms";
import { inquiryChanges } from "./inquiries";
import { fileChanges, fileReads } from "./files";
import { contractChanges, contractReads } from "./client-contracts";
import { calendarChanges, calendarReads } from "./calendar";
import { messageChanges, messageReads } from "./messages";
import { notificationChanges, notificationReads } from "./notifications";
import { reportChanges, reportReads } from "./reports";
import { settingsChanges, settingsReads } from "./settings";
import { staffAccountChanges, staffAccountReads } from "./staff-accounts";
import { helpCenterChanges, helpCenterReads } from "./help-center";
import { accountPageChanges, accountPageReads } from "./client-accounts";

/** The tools behind `MCP_PAGE_TOOLS`, by page. Some join an area that already existed. */
export const pageReadAreas = {
  ...dashboardReads,
  ...clientReads,
  ...assignedInputReads,
  ...fileReads,
  ...contractReads,
  ...calendarReads,
  ...messageReads,
  ...notificationReads,
  ...reportReads,
  ...settingsReads,
  ...staffAccountReads,
  ...helpCenterReads,
  ...accountPageReads,
} as const;
export const pageChangeAreas = {
  ...clientChanges,
  ...projectChanges,
  ...contentChanges,
  ...assignedInputChanges,
  ...formChanges,
  ...inquiryChanges,
  ...fileChanges,
  ...contractChanges,
  ...calendarChanges,
  ...messageChanges,
  ...notificationChanges,
  ...reportChanges,
  ...settingsChanges,
  ...staffAccountChanges,
  ...helpCenterChanges,
  ...accountPageChanges,
} as const;

/** Whether a tool waits for `MCP_PAGE_TOOLS`, whatever area it is in. */
export const isPageTool = (name: string) =>
  Object.hasOwn(pageReadAreas, name) || Object.hasOwn(pageChangeAreas, name);
