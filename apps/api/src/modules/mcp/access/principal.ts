export interface StaffPrincipal {
  source: "mcp";
  agencyId: string;
  userId: string;
  applicationId: string;
  grantId: string;
  requestId: string;
  agency: string;
  displayName: string;
  capabilities: ["whoami"];
}
