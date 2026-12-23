import { FORM_STATUSES, type FormsQuery } from "@cpsdesk/contracts";
import { forms, sql, type SQL } from "@cpsdesk/db";

/** Each ends in the id, so a form never moves between pages of the same list. */
export const FORMS_ORDER: Record<FormsQuery["sort"], SQL[]> = {
  // By status, then longest there first, but newest answers first.
  review: [
    sql`array_position(${sql.param([...FORM_STATUSES])}::text[], ${forms.status})`,
    sql`case when ${forms.status} = 'completed' then ${forms.statusSince} end desc`,
    sql`${forms.statusSince} asc`,
    sql`${forms.id} asc`,
  ],
  newest: [sql`${forms.createdAt} desc`, sql`${forms.id} desc`],
  oldest: [sql`${forms.createdAt} asc`, sql`${forms.id} asc`],
  title: [sql`lower(${forms.title}) asc`, sql`${forms.id} asc`],
};
