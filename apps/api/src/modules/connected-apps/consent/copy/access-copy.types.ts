import type { AccessScope } from "@cpsdesk/contracts";

export interface AccessCopy {
  /** A short name for each area. */
  names: Record<AccessScope, string>;
  /** One line on what the app can do in that area. */
  areas: Record<AccessScope, string>;
}
