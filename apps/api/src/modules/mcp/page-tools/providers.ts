import type { Provider } from "@nestjs/common";
import { ClientRecordChanges } from "../../clients/clients.changes";
import { SignUpChanges } from "../../clients/sign-ups/sign-ups.changes";
import { SignUpReads } from "../../clients/sign-ups/sign-ups.mcp";
import { TeamWorkReads } from "../../dashboard/team-work/team-work.mcp";
import { PostApprovalChanges } from "../../content/approval/approval.changes";
import { ContentManagementChanges } from "../../content/content-management.changes";
import { PostNoteChanges } from "../../content/posts/own-part/own-note.changes";
import { PhaseNoteChanges } from "../../projects/phases/own-part/own-note.changes";
import { ProjectDetailChanges } from "../../projects/projects.changes";
import { FormWithdrawalChanges } from "../../forms/build/form-withdrawal.changes";
import { LeadChanges } from "../../inquiries/leads/leads.changes";
import { InquiryListChanges } from "../../inquiries/manage/inquiry-list.changes";
import { MyContractReads } from "../../contracts/client/my-contracts.mcp";
import { ContractChanges } from "../../contracts/mcp/contracts.changes";
import { ContractReads } from "../../contracts/mcp/contracts.mcp";
import { LibraryReads } from "../../library/library.mcp";
import { LibraryChanges } from "../../library/library.changes";
import { AvailabilityReads } from "../../meetings/availability/availability.mcp";
import { AvailabilityChanges } from "../../meetings/availability/availability.changes";
import { MessageSearchReads } from "../../messages/search/message-search.mcp";
import { ChatManagementChanges } from "../../messages/chat-management.changes";
import { PreferenceReads } from "../../notifications/preferences/preferences.mcp";
import { NotificationSettingsChanges } from "../../notifications/notification-settings.changes";
import { ReportTemplateReads } from "../../reports/templates/report-templates.mcp";
import { ReportRequestChanges } from "../../reports/plan/requests/requests.changes";
import { ReviewerChanges } from "../../reports/review/reviewers.changes";
import { ReportTemplateChanges } from "../../reports/templates/report-templates.changes";
import { StaffReads } from "../../settings/staff/staff.mcp";
import { StaffInvitationChanges } from "../../settings/staff/invitations.changes";
import { CompanyChanges } from "../../settings/company/company.changes";
import { DepartmentChanges } from "../../settings/departments/departments.changes";
import { ClientPostReads } from "../../content/posts/client-posts.mcp";
import { ClientPhaseReads } from "../../projects/phases/client-phases.mcp";
import { SharedFileReads } from "../../library/client/shared-files.mcp";
import { ClientApprovalChanges } from "../client/client-approvals.changes";
import { ClientMeetingChanges } from "../../meetings/client/client-meetings.changes";
import { FormDraftChanges } from "../../forms/answer/form-draft.changes";
import { MyCompanyChanges } from "../../profile/company/my-company.changes";
import { PageChanges } from "./page-changes";
import { PageReads } from "./page-reads";

const reads = [
  TeamWorkReads,
  SignUpReads,
  LibraryReads,
  ContractReads,
  AvailabilityReads,
  MessageSearchReads,
  PreferenceReads,
  ReportTemplateReads,
  StaffReads,
  ClientPostReads,
  ClientPhaseReads,
  SharedFileReads,
  MyContractReads,
];

const changes = [
  ClientRecordChanges,
  SignUpChanges,
  ProjectDetailChanges,
  PhaseNoteChanges,
  ContentManagementChanges,
  PostApprovalChanges,
  PostNoteChanges,
  FormWithdrawalChanges,
  LeadChanges,
  InquiryListChanges,
  LibraryChanges,
  ContractChanges,
  AvailabilityChanges,
  ChatManagementChanges,
  NotificationSettingsChanges,
  ReportRequestChanges,
  ReviewerChanges,
  ReportTemplateChanges,
  StaffInvitationChanges,
  CompanyChanges,
  DepartmentChanges,
  ClientApprovalChanges,
  ClientMeetingChanges,
  FormDraftChanges,
  MyCompanyChanges,
];

/** A page adds its tools by listing their class above. */
export const pageToolProviders: Provider[] = [
  ...reads,
  ...changes,
  {
    provide: PageReads,
    inject: reads,
    useFactory: (...pages: ConstructorParameters<typeof PageReads>[0][number][]) =>
      new PageReads(pages),
  },
  {
    provide: PageChanges,
    inject: changes,
    useFactory: (...pages: ConstructorParameters<typeof PageChanges>[0][number][]) =>
      new PageChanges(pages),
  },
];
