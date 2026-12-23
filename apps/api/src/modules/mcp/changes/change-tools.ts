import { toolTitle } from "../registry/tool-title";
import { ClientChanges } from "../client/client-changes";
import { TeamFormChanges } from "../../team-forms/team-forms.changes";
import { StaffChanges } from "../../settings/staff/staff.changes";
import { PermissionChanges } from "../../settings/permissions/permissions.changes";
import { BrandingChanges } from "../../settings/branding/branding.changes";
import { PhotoChanges } from "../../photos/photos.changes";
import { AccessCatalog } from "../../oauth/access-catalog";
import { CommunicationsChanges } from "../../messages/communications.changes";
import { SentAnnouncementsChanges } from "../../announcements/sent/sent-announcements.changes";
import { AppointmentsChanges } from "../../meetings/appointments.changes";
import { PublicationChanges } from "../../content/publication.changes";
import { ProjectPhaseChanges } from "../../projects/phases/project-phase.changes";
import { PhaseApprovalChanges } from "../../projects/phases/approval/phase-approval.changes";
import { ReviewChanges } from "../../reports/review.changes";
import { AccountChanges } from "../../profile/account.changes";
import { HttpException, Injectable } from "@nestjs/common";
import {
  SHARED_SCOPES,
  changeAreas,
  changeInputs,
  textDraftInputs,
  confirmInput,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { NoteChanges } from "../../clients/details/notes.changes";
import { PhaseChanges } from "../../projects/phases/own-part/own-assignment.changes";
import { ContentChanges } from "../../content/content.changes";
import { FormChanges } from "../../forms/forms.changes";
import { InquiryChanges } from "../../inquiries/inquiries.changes";
import { ReportChanges } from "../../reports/reports.changes";
import { MessageChanges } from "../../messages/messages.changes";
import { NotificationChanges } from "../../notifications/inbox/notifications.changes";
import { logFailure } from "../registry/log-failure";
import type { StaffTool } from "../registry/staff-tool";
import { ConfirmationService, UnknownChange, StaleChange } from "./confirmation.service";
import type { Change } from "./change";

// Classify the effect being proposed. Preparation itself cannot apply it.
const destructive = new Set<Change["name"]>([
  "cancel_meeting",
  "respond_to_meeting",
  "respond_to_my_meeting",
  "set_meeting_time",
  "resend_booking_request",
  "resend_team_invite",
  "submit_my_form",
  "update_phase",
  "update_website_address",
  "assign_staff_to_manager",
  "update_staff",
  "withdraw_booking_request",
  "withdraw_phase_approval",
  "delete_phase",
  "delete_form",
  "delete_team_form",
  "edit_announcement",
  "delete_announcement",
  "remove_login_slide",
  "remove_report_activity",
  "remove_teammate",
  "revoke_team_invite",
  "close_team_form",
  "close_activity_report",
  "set_staff_active",
  "set_staff_permissions",
  "set_role_permissions",
  "save_my_client_note",
]);

export const unknownOutcome = "Outcome unknown. Check the record. Do not repeat this change.";
export const changeFailure = "Unable to complete this request. Check the record before retrying.";
function failure(error: unknown) {
  if (error instanceof UnknownChange) return unknownOutcome;
  if (error instanceof StaleChange) return "The record or access changed. Prepare a new summary.";
  if (error instanceof HttpException && error.getStatus() < 500)
    return "Not found or no longer available.";
  return changeFailure;
}

@Injectable()
export class ChangeTools {
  private readonly changes: Change[];
  constructor(
    private readonly service: ConfirmationService,
    clients: ClientChanges,
    private readonly catalog: AccessCatalog,
    branding: BrandingChanges,
    photos: PhotoChanges,
    notes: NoteChanges,
    phases: PhaseChanges,
    content: ContentChanges,
    forms: FormChanges,
    inquiries: InquiryChanges,
    reports: ReportChanges,
    messages: MessageChanges,
    notifications: NotificationChanges,
    communications: CommunicationsChanges,
    sentAnnouncements: SentAnnouncementsChanges,
    appointments: AppointmentsChanges,
    publication: PublicationChanges,
    projectPhase: ProjectPhaseChanges,
    phaseApproval: PhaseApprovalChanges,
    review: ReviewChanges,
    account: AccountChanges,
    staff: StaffChanges,
    permissions: PermissionChanges,
    teamForms: TeamFormChanges,
  ) {
    this.changes = [
      clients,
      ...(catalog.imagesEnabled ? [branding, photos] : []),
      notes,
      phases,
      content,
      forms,
      inquiries,
      reports,
      messages,
      notifications,
      communications,
      sentAnnouncements,
      appointments,
      publication,
      projectPhase,
      phaseApproval,
      review,
      account,
      staff,
      permissions,
      teamForms,
    ].flatMap((module) => module.tools());
  }
  tools() {
    return [...this.changes.map((tool) => this.entry(tool)), this.entry()];
  }
  private entry(tool?: Change): StaffTool {
    const name = tool?.name ?? "confirm_change";
    const inputSchema: z.ZodObject = tool ? changeInputs[tool.name] : confirmInput;
    const draft = name === "create_content_draft" || name === "update_content_draft";
    const description = tool
      ? tool.immediate
        ? tool.title
        : "Prepare only. " + tool.title + " Ask before confirming."
      : "Apply once after explicit agreement in chat. Send the exact code and unchanged summary.";
    return {
      name,
      access: tool ? changeAreas[tool.name] : null,
      imageAccess: draft && this.catalog.imagesEnabled ? "content_images:write" : undefined,
      available: (p) =>
        tool ? tool.available(p) : this.changes.some((t) => !t.immediate && t.available(p)),
      register: (server, p) => {
        const linked = draft && this.catalog.imagesEnabled && p.access.has("content_images:write");
        const downloads =
          linked || name === "set_logo" || name === "set_my_photo" || name === "add_login_slide";
        const schema: z.ZodObject = draft && !linked ? textDraftInputs[name] : inputSchema;
        server.registerTool(
          name,
          {
            title: toolTitle(name),
            description: downloads
              ? description +
                " Use a public HTTPS imageUrl. The image is fetched during preparation."
              : description,
            inputSchema: schema,
            annotations: {
              readOnlyHint: false,
              destructiveHint: !tool || destructive.has(tool.name),
              idempotentHint: !tool || tool.immediate,
              openWorldHint:
                downloads ||
                (!tool &&
                  (!!p.clientAccountId ||
                    p.access.has("staff:write") ||
                    p.access.has("team_forms:write") ||
                    SHARED_SCOPES.some((scope) => p.access.has(scope)))),
            },
          },
          async (args, ctx) => {
            const { signal } = ctx.mcpReq;
            try {
              const structuredContent = tool
                ? await this.service.prepare(p, tool, args, signal)
                : await this.service.confirm(p, this.changes, confirmInput.parse(args), signal);
              return {
                structuredContent,
                content: [{ type: "text" as const, text: JSON.stringify(structuredContent) }],
              };
            } catch (error) {
              const text = failure(error);
              if (text === changeFailure && !signal.aborted) {
                const { requestId } = p;
                logFailure({ event: "mcp_change_failed", operation: name, requestId }, error);
              }
              return { isError: true, content: [{ type: "text" as const, text }] };
            }
          },
        );
      },
    };
  }
}
