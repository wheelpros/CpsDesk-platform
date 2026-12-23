import { and, eq, teamForms, type TenantTx } from "@cpsdesk/db";
import { notFound } from "../../../core/http/not-found";
import type { TeamViewer } from "../team-viewer";

/** The form, locked against new uploads and answers, for its sender or the Director. */
export async function lockManaged(tx: TenantTx, viewer: TeamViewer, id: string) {
  const [form] = await tx
    .select()
    .from(teamForms)
    .where(
      and(eq(teamForms.id, id), viewer.director ? undefined : eq(teamForms.senderId, viewer.id)),
    )
    .for("update");
  if (!form) throw notFound();
  return form;
}
