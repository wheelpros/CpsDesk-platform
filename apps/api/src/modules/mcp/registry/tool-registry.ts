import { PageReads } from "../page-tools/page-reads";
import { AccountReads } from "../client/client-reads";
import { ChangeTools } from "../changes/change-tools";
import { ContentReads } from "../../content/content.mcp";
import { TeamFormReads } from "../../team-forms/team-forms.mcp";
import { FormReads } from "../../forms/forms.mcp";
import { InquiryReads } from "../../inquiries/inquiries.mcp";
import { ReportReads } from "../../reports/reports.mcp";
import { MessageReads } from "../../messages/messages.mcp";
import { TrackingReads } from "../../audit/audit.mcp";
import { SettingsReads } from "../../settings/settings.mcp";
import { NoteReads } from "../../clients/directory/notes.mcp";
import { WeeklyReads } from "../../projects/briefs/weekly.mcp";
import { Injectable } from "@nestjs/common";
import { isClientScope, type AccessScope } from "@cpsdesk/contracts";
import { SummaryRead } from "../../dashboard/my-work/summary.mcp";
import { ClientReads } from "../../clients/directory/clients.mcp";
import { ProjectReads } from "../../projects/briefs/projects.mcp";
import { MeetingReads } from "../../meetings/schedule/meetings.mcp";
import { AppointmentReads } from "../../meetings/schedule/appointments.mcp";
import { NotificationReads } from "../../notifications/inbox/notifications.mcp";
import { AnnouncementReads } from "../../announcements/announcements.mcp";
import { AccessCatalog } from "../../oauth/access-catalog";
import { whoamiTool } from "../../profile/whoami.mcp";
import type { StaffPrincipal } from "../access/principal";
import type { StaffTool } from "./staff-tool";

/** Stops the app from starting with a tool nobody can approve, or an area that opens nothing. */
export function checkTools(tools: readonly StaffTool[], released: readonly AccessScope[]) {
  if (new Set(tools.map((tool) => tool.name)).size !== tools.length)
    throw new Error("Duplicate tool name");
  const used = new Set(tools.flatMap((tool) => tool.access ?? []));
  for (const tool of tools) if (tool.imageAccess) used.add(tool.imageAccess);
  if (released.length !== used.size || !released.every((access) => used.has(access)))
    throw new Error("Released access and registered tools differ");
  return tools;
}

@Injectable()
export class ToolRegistry {
  readonly staffEnabled: boolean;
  private readonly tools: readonly StaffTool[];

  constructor(
    accounts: AccountReads,
    catalog: AccessCatalog,
    changes: ChangeTools,
    contentReads: ContentReads,
    formReads: FormReads,
    inquiryReads: InquiryReads,
    reportReads: ReportReads,
    messageReads: MessageReads,
    trackingReads: TrackingReads,
    settingsReads: SettingsReads,
    noteReads: NoteReads,
    weeklyReads: WeeklyReads,
    summaryRead: SummaryRead,
    clientReads: ClientReads,
    projectReads: ProjectReads,
    meetingReads: MeetingReads,
    appointmentReads: AppointmentReads,
    notificationReads: NotificationReads,
    announcementReads: AnnouncementReads,
    teamFormReads: TeamFormReads,
    pageReads: PageReads,
  ) {
    this.staffEnabled = catalog.staffEnabled;
    const staff = [
      contentReads,
      formReads,
      inquiryReads,
      reportReads,
      messageReads,
      trackingReads,
      settingsReads,
      noteReads,
      weeklyReads,
    ];
    const modules = [
      ...(catalog.clientsEnabled ? [accounts] : []),
      ...(this.staffEnabled ? staff : []),
      ...(catalog.teamFormsEnabled ? [teamFormReads] : []),
      summaryRead,
      clientReads,
      projectReads,
      meetingReads,
      appointmentReads,
      notificationReads,
      announcementReads,
    ];
    const reads = catalog.released.length ? modules.flatMap((module) => module.tools()) : [];
    const isOffered = ({ access }: StaffTool) => !access || catalog.released.includes(access);
    // Some pages extend client accounts, which may be off.
    const pages = catalog.pageToolsEnabled ? pageReads.tools().filter(isOffered) : [];
    const writes = catalog.changesEnabled ? changes.tools().filter(isOffered) : [];
    this.tools = checkTools([whoamiTool, ...reads, ...pages, ...writes], catalog.released);
  }

  for(principal: StaffPrincipal) {
    return this.tools.filter(
      ({ access, available }) =>
        (access === null ||
          (isClientScope(access) === !!principal.clientAccountId &&
            principal.access.has(access))) &&
        (!available || available(principal)),
    );
  }

  /** A name that is safe to record. Callers can send anything as a tool name. */
  recordedName(name: unknown) {
    return this.tools.find((tool) => tool.name === name)?.name ?? "unknown";
  }
}
