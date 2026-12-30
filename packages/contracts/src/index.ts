/*
 * One definition of every request and reply, shared by the web app, the API
 * and (later) the AI server. The API validates input with these schemas and
 * the web app types its calls with them. Each module keeps its own folder.
 */
export * from "./shared/locale";
export * from "./shared/http";
export * from "./shared/paging";
export * from "./shared/contact-fields";
export * from "./shared/time-zone";
export * from "./shared/questions";
export * from "./shared/estimates";
export * from "./shared/approvals";
export * from "./shared/assigned-inputs";
export * from "./agency";
export * from "./auth";
export * from "./shared-sign-in";
export * from "./audit";
export * from "./shell";
export * from "./clients";
export * from "./profile";
export * from "./projects";
export * from "./phases";
export * from "./dashboard";
export * from "./meetings";
export * from "./library";
export * from "./client-contracts";
export * from "./forms";
export * from "./team-forms";
export * from "./content";
export * from "./reports";
export * from "./messages";
export * from "./push";
export * from "./notifications";
export * from "./announcements";
export * from "./inquiries";
export * from "./settings";
export * from "./help-center";
export * from "./demo";
export * from "./sales";
export * from "./mcp/whoami";
export * from "./mcp/client-accounts";
export * from "./mcp/activity";
export * from "./mcp/schedule";
export * from "./mcp/clients";
export * from "./mcp/projects";

export * from "./connected-apps";
export * from "./mcp/reads";
export * from "./mcp/changes";
export * from "./mcp/public-inquiries";
export * from "./mcp/calendar";
export * from "./mcp/page-tools";
export * from "./mcp/staff";
export * from "./content/mcp";
export * from "./forms/mcp";
export * from "./team-forms/mcp";
export * from "./inquiries/mcp";
export * from "./messages/mcp";
export * from "./audit/mcp";
export * from "./settings/mcp";
export * from "./reports/mcp";
