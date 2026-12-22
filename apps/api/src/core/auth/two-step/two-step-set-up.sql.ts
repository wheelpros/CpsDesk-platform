import { sql } from "@cpsdesk/db";

/**
 * Whether a listed person has set two-step sign-in up. Names the outer table
 * in full, as invitationUndeliveredSql does and for the same reason.
 */
export const hasTwoStepSql = sql<boolean>`exists (
  select 1 from two_step_settings t where t.user_id = "users"."id")`;
