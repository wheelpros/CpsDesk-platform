import type { HeldArea } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../auth/sessions/sessions.repository";

/** One thing a staff member holds: a client, a project, a review or a meeting. */
export interface HeldWork {
  id: string;
  title: string;
  /** A meeting's time; null for the rest. */
  at: Date | null;
  /** Whether the person asked about may take it over. False when nobody was named. */
  moves: boolean;
  /** It would overlap something they already have. */
  clashes: boolean;
}

export interface Handover {
  agency: AgencyRow;
  from: UserRow;
  to: UserRow;
  by: UserRow;
  actor: Actor;
}

/**
 * What a module knows about the work a staff member holds in it. Settings asks
 * each module when someone leaves, and never reads their tables itself.
 */
export interface StaffWork {
  readonly area: HeldArea;
  heldBy(agencyId: string, from: UserRow, to: UserRow | null): Promise<HeldWork[]>;
  /** Moves what may move. Runs inside the change that deactivates the person. */
  handOver(handover: Handover): Promise<void>;
}
