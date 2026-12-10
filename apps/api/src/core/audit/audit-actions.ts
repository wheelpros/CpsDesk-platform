import type { AuditAction } from "@cpsdesk/contracts";

// Every audited write names an action from the catalogue Tracking reads.
declare module "@cpsdesk/db" {
  interface AuditActionRegistry {
    action: AuditAction;
  }
}
