import {
  ADMIN_SCOPES,
  FORM_DELETION_SCOPES,
  isClientScope,
  type AccessScope,
} from "@cpsdesk/contracts";

/** Groups in the order the Director reads them: staff modules, then the client portal's. */
export const GROUPS = [
  "overview",
  "clients",
  "content",
  "forms",
  "teamForms",
  "inquiries",
  "files",
  "reports",
  "messages",
  "updates",
  "company",
  "staff",
  "profile",
  "myWork",
  "myMeetings",
  "myForms",
  "myContent",
  "myMessages",
  "myUpdates",
  "myTeam",
] as const;
export type AreaGroup = (typeof GROUPS)[number];

/** Each area's module. A new scope fails the type check until it is placed. */
const GROUP_OF = {
  "work:read": "overview",
  "summaries:read": "overview",
  "tracking:read": "overview",
  "clients:read": "clients",
  "client_notes:read": "clients",
  "client_notes:write": "clients",
  "projects:read": "clients",
  "projects:write": "clients",
  "phases:write": "clients",
  "phase_deletion:write": "clients",
  "content:read": "content",
  "content:write": "content",
  "publishing:write": "content",
  "content_images:write": "content",
  "forms:read": "forms",
  "forms:write": "forms",
  "form_review:write": "forms",
  "form_deletion:write": "forms",
  "team_forms:read": "teamForms",
  "team_forms:write": "teamForms",
  "team_form_answers:write": "teamForms",
  "inquiries:read": "inquiries",
  "inquiries:write": "inquiries",
  "inquiry_updates:write": "inquiries",
  "reports:read": "reports",
  "reports:write": "reports",
  "report_submission:write": "reports",
  "report_reviews:write": "reports",
  "messages:read": "messages",
  "messages:write": "messages",
  "chat_sending:write": "messages",
  "meetings:read": "messages",
  "meetings:write": "messages",
  "announcements:read": "updates",
  "announcements:write": "updates",
  "notifications:read": "updates",
  "notifications:write": "updates",
  "settings:read": "company",
  "branding:write": "company",
  "website:write": "company",
  "permissions:read": "staff",
  "permissions:write": "staff",
  "staff:write": "staff",
  "profile:write": "profile",
  "profile_photo:write": "profile",
  "my_overview:read": "myWork",
  "my_projects:read": "myWork",
  "my_calendar:read": "myWork",
  "my_meetings:read": "myMeetings",
  "my_meetings:write": "myMeetings",
  "my_bookings:read": "myMeetings",
  "my_responses:write": "myMeetings",
  "my_forms:read": "myForms",
  "my_forms:write": "myForms",
  "my_content:read": "myContent",
  "my_messages:read": "myMessages",
  "my_messages:write": "myMessages",
  "my_sending:write": "myMessages",
  "my_announcements:read": "myUpdates",
  "my_notifications:read": "myUpdates",
  "my_notifications:write": "myUpdates",
  "my_team:read": "myTeam",
  "my_team:write": "myTeam",
  "team_work:read": "overview",
  "sign_ups:read": "clients",
  "clients:write": "clients",
  "project_details:write": "clients",
  "work_notes:write": "clients",
  "assigned_inputs:write": "clients",
  "content_management:write": "content",
  "form_withdrawal:write": "forms",
  "leads:write": "inquiries",
  "files:read": "files",
  "files:write": "files",
  "contracts:read": "files",
  "contracts:write": "files",
  "availability:write": "messages",
  "chat_management:write": "messages",
  "notification_settings:write": "updates",
  "report_requests:write": "reports",
  "staff:read": "staff",
  "company:write": "company",
  "help_center:read": "company",
  "help_center:write": "company",
  "my_files:read": "myWork",
  "my_contracts:read": "myWork",
  "my_help_center:read": "myWork",
  "my_approvals:write": "myContent",
  "my_meeting_changes:write": "myMeetings",
  "my_company:write": "myTeam",
} as const satisfies Record<AccessScope, AreaGroup>;

export type Audience = "staff" | "client";

export interface GroupedAreas {
  group: AreaGroup;
  areas: AccessScope[];
}

export const groupOf = (scope: AccessScope): AreaGroup => GROUP_OF[scope];

export const audienceOf = (scope: AccessScope): Audience =>
  isClientScope(scope) ? "client" : "staff";

const SENSITIVE: ReadonlySet<AccessScope> = new Set([...ADMIN_SCOPES, ...FORM_DELETION_SCOPES]);

/** Changes are marked apart from views; the admin and deletion areas also as sensitive. */
export const isChange = (scope: AccessScope) => scope.endsWith(":write");
export const isSensitive = (scope: AccessScope) => SENSITIVE.has(scope);

/**
 * The areas one audience can be given, by module, views before changes.
 * `matches` narrows them to a search; groups left empty are dropped.
 */
export function groupAreas(
  available: readonly AccessScope[],
  audience: Audience,
  matches: (scope: AccessScope) => boolean = () => true,
): GroupedAreas[] {
  const areas = available.filter((scope) => audienceOf(scope) === audience && matches(scope));
  return GROUPS.map((group) => ({
    group,
    areas: areas
      .filter((scope) => GROUP_OF[scope] === group)
      .toSorted((one, other) => Number(isChange(one)) - Number(isChange(other))),
  })).filter(({ areas: inGroup }) => inGroup.length > 0);
}
