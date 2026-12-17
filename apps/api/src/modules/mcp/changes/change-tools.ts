import { StaffChanges } from "../../settings/staff/staff.changes";
import { PermissionChanges } from "../../settings/permissions/permissions.changes";
import { CommunicationsChanges } from "../../messages/communications.changes";
import { AppointmentsChanges } from "../../meetings/appointments.changes";
import { PublicationChanges } from "../../content/publication.changes";
import { ProjectPhaseChanges } from "../../projects/phases/project-phase.changes";
import { ReviewChanges } from "../../reports/review.changes";
import { AccountChanges } from "../../profile/account.changes";
import { HttpException, Injectable } from "@nestjs/common";
import { SHARED_SCOPES, changeAreas, changeInputs, confirmInput } from "@cpsdesk/contracts";
import { z } from "zod";
import { NoteChanges } from "../../clients/details/notes.changes";
import { PhaseChanges } from "../../projects/phases/phases.changes";
import { ContentChanges } from "../../content/content.changes";
import { FormChanges } from "../../forms/forms.changes";
import { InquiryChanges } from "../../inquiries/inquiries.changes";
import { ReportChanges } from "../../reports/reports.changes";
import { MessageChanges } from "../../messages/messages.changes";
import { NotificationChanges } from "../../notifications/inbox/notifications.changes";
import type { StaffTool } from "../registry/staff-tool";
import { ConfirmationService, UnknownChange, StaleChange } from "./confirmation.service";
import type { Change } from "./change";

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
    notes: NoteChanges,
    phases: PhaseChanges,
    content: ContentChanges,
    forms: FormChanges,
    inquiries: InquiryChanges,
    reports: ReportChanges,
    messages: MessageChanges,
    notifications: NotificationChanges,
    communications: CommunicationsChanges,
    appointments: AppointmentsChanges,
    publication: PublicationChanges,
    projectPhase: ProjectPhaseChanges,
    review: ReviewChanges,
    account: AccountChanges,
    staff: StaffChanges,
    permissions: PermissionChanges,
  ) {
    this.changes = [
      notes,
      phases,
      content,
      forms,
      inquiries,
      reports,
      messages,
      notifications,
      communications,
      appointments,
      publication,
      projectPhase,
      review,
      account,
      staff,
      permissions,
    ].flatMap((module) => module.tools());
  }
  tools() {
    return [...this.changes.map((tool) => this.entry(tool)), this.entry()];
  }
  private entry(tool?: Change): StaffTool {
    const name = tool?.name ?? "confirm_change";
    const inputSchema: z.ZodObject = tool ? changeInputs[tool.name] : confirmInput;
    const description = tool
      ? tool.immediate
        ? tool.title
        : "Prepare only. " + tool.title + " Ask before confirming."
      : "Apply once after explicit agreement in chat. Send the exact code and unchanged summary.";
    return {
      name,
      access: tool ? changeAreas[tool.name] : null,
      available: (p) =>
        tool ? tool.available(p) : this.changes.some((t) => !t.immediate && t.available(p)),
      register: (server, p) => {
        server.registerTool(
          name,
          {
            description,
            inputSchema,
            annotations: {
              readOnlyHint: false,
              destructiveHint: !tool,
              idempotentHint: !tool || tool.immediate,
              openWorldHint:
                !tool &&
                (p.access.has("staff:write") || SHARED_SCOPES.some((scope) => p.access.has(scope))),
            },
          },
          async (args, ctx) => {
            try {
              const signal = ctx.mcpReq.signal;
              const structuredContent = tool
                ? await this.service.prepare(p, tool, args, signal)
                : await this.service.confirm(p, this.changes, confirmInput.parse(args), signal);
              return {
                structuredContent,
                content: [{ type: "text" as const, text: JSON.stringify(structuredContent) }],
              };
            } catch (error) {
              return { isError: true, content: [{ type: "text" as const, text: failure(error) }] };
            }
          },
        );
      },
    };
  }
}
