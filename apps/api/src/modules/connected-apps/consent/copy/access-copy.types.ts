import type { AccessScope } from "@cpsdesk/contracts";

export interface AccessCopy {
  changes: string;
  actions: string;
  choose: string;
  limit: string;
  areas: Record<AccessScope, string>;
}
