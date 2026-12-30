import { eq, sql } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import type { TenantTx } from "../client";
import {
  activityReports,
  announcements,
  bookingRequests,
  clientAccounts,
  contentPosts,
  contractTemplates,
  contracts,
  demoRequests,
  departments,
  forms,
  helpQuestions,
  inquiries,
  inquiryLeads,
  libraryFiles,
  libraryFolders,
  loginSlides,
  meetings,
  projectPhases,
  projects,
  reportTemplates,
  signUpRequests,
  users,
} from "../schema";

/** How a person recognises a target, and the client it belongs to. */
export interface TargetFacts {
  label: string | null;
  clientAccountId: string | null;
}

type Lookup = (tx: TenantTx, id: string) => Promise<TargetFacts | undefined>;

const fromTable =
  (table: PgTable, idColumn: PgColumn, label: PgColumn, client?: PgColumn): Lookup =>
  async (tx, id) => {
    const [row] = await tx
      .select({ label, clientAccountId: client ?? sql<null>`null` })
      .from(table)
      .where(eq(idColumn, id));
    return row as TargetFacts | undefined;
  };

const phase: Lookup = async (tx, id) => {
  const [row] = await tx
    .select({ label: projectPhases.title, clientAccountId: projects.clientAccountId })
    .from(projectPhases)
    .innerJoin(projects, eq(projects.id, projectPhases.projectId))
    .where(eq(projectPhases.id, id));
  return row;
};

const LOOKUPS: Record<string, Lookup> = {
  client_account: fromTable(
    clientAccounts,
    clientAccounts.id,
    clientAccounts.name,
    clientAccounts.id,
  ),
  project: fromTable(projects, projects.id, projects.title, projects.clientAccountId),
  phase,
  content_post: fromTable(
    contentPosts,
    contentPosts.id,
    contentPosts.title,
    contentPosts.clientAccountId,
  ),
  form: fromTable(forms, forms.id, forms.title, forms.clientAccountId),
  inquiry: fromTable(inquiries, inquiries.id, inquiries.title),
  inquiry_lead: fromTable(
    inquiryLeads,
    inquiryLeads.id,
    inquiryLeads.name,
    inquiryLeads.clientAccountId,
  ),
  meeting: fromTable(meetings, meetings.id, meetings.topic, meetings.clientAccountId),
  booking_request: fromTable(
    bookingRequests,
    bookingRequests.id,
    bookingRequests.topic,
    bookingRequests.clientAccountId,
  ),
  contract: fromTable(contracts, contracts.id, contracts.title, contracts.clientAccountId),
  contract_template: fromTable(contractTemplates, contractTemplates.id, contractTemplates.name),
  library_file: fromTable(libraryFiles, libraryFiles.id, libraryFiles.name),
  library_folder: fromTable(libraryFolders, libraryFolders.id, libraryFolders.name),
  activity_report: fromTable(activityReports, activityReports.id, activityReports.title),
  report_template: fromTable(reportTemplates, reportTemplates.id, reportTemplates.name),
  announcement: fromTable(announcements, announcements.id, announcements.title),
  sign_up_request: fromTable(signUpRequests, signUpRequests.id, signUpRequests.companyName),
  user: fromTable(users, users.id, users.name, users.clientAccountId),
  department: fromTable(departments, departments.id, departments.name),
  demo_request: fromTable(demoRequests, demoRequests.id, demoRequests.company),
  login_slide: fromTable(loginSlides, loginSlides.id, loginSlides.title),
  help_question: fromTable(helpQuestions, helpQuestions.id, helpQuestions.question),
};

/** Whether a target type is a record that can be looked up, and so can be gone. */
export const isNamedTarget = (type: string) => Object.hasOwn(LOOKUPS, type);

/** The target as it is now, or undefined when it is gone or not a record Tracking names. */
export function targetFacts(tx: TenantTx, type: string, id: string) {
  return LOOKUPS[type]?.(tx, id);
}
