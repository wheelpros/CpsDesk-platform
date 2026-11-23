import { sql, type TenantTx } from "@cpsdesk/db";

/**
 * A phase is complete when it has active people on it and every one of them
 * has marked their part done. Deactivated people don't hold it open (D-02).
 * Runs in the caller's transaction, after any change to the people or their
 * statuses, so the flag never disagrees with the rows.
 */
export async function recomputeCompletion(tx: TenantTx, phaseId: string): Promise<void> {
  await tx.execute(sql`
    update project_phases p set is_complete = (
      exists (select 1 from phase_assignments a join users u on u.id = a.user_id
              where a.phase_id = p.id and u.status = 'active')
      and not exists (select 1 from phase_assignments a join users u on u.id = a.user_id
                      where a.phase_id = p.id and u.status = 'active' and a.status <> 'done'))
    where p.id = ${phaseId}`);
}
