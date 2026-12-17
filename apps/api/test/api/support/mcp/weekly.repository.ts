import { createDb, phaseAssignmentEvents, withTenant } from "@cpsdesk/db";
import { agencyIdOf } from "../people";
import type { TestApp } from "../test-app";

export async function seedCompletionHistory(portal: TestApp, phaseId: string, userId: string) {
  const agencyId = await agencyIdOf(portal.app, "demo");
  const { db, pool } = createDb(portal.database.ownerUrl, 1);
  const event = (time: string, status: "done" | "in_progress") => ({
    agencyId,
    phaseId,
    userId,
    status,
    changedAt: new Date(time),
  });
  try {
    await withTenant(db, agencyId, (tx) =>
      tx.insert(phaseAssignmentEvents).values([
        // Midnight on April 1 in London, just after the clocks changed.
        event("2024-03-31T23:00:00Z", "done"),
        event("2024-04-09T12:00:00Z", "done"),
        event("2024-04-15T12:00:00Z", "in_progress"),
        event("2024-04-16T12:00:00Z", "done"),
        event("2024-04-17T12:00:00Z", "in_progress"),
        event("2024-04-22T12:00:00Z", "done"),
      ]),
    );
  } finally {
    await pool.end();
  }
}
