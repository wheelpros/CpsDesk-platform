import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  count,
  eq,
  isNotNull,
  recordAudit,
  teamAnswers,
  teamForms,
  teamRecipients,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { formChanged } from "../../forms/form-errors";
import type { TeamViewer } from "../team-viewer";
import { lockManaged } from "./managed-form.repository";

/** Removes a team form for good, with its questions, answers and files. */
@Injectable()
export class TeamFormDeletionRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The keys of its files, to erase after the commit. Refused if someone answered since. */
  delete(
    agencyId: string,
    viewer: TeamViewer,
    id: string,
    answered: number,
    actor: Actor,
  ): Promise<string[]> {
    return withTenant(this.db, agencyId, async (tx) => {
      const form = await lockManaged(tx, viewer, id);
      const [now] = await tx
        .select({ answered: count(teamRecipients.submittedAt) })
        .from(teamRecipients)
        .where(eq(teamRecipients.formId, id));
      if (now!.answered !== answered) throw formChanged();
      const files = await tx
        .select({ key: teamAnswers.storageKey })
        .from(teamAnswers)
        .where(and(eq(teamAnswers.formId, id), isNotNull(teamAnswers.storageKey)));
      await tx.delete(teamForms).where(eq(teamForms.id, id));
      await recordAudit(tx, agencyId, actor, {
        action: "team_form.deleted",
        targetType: "team_form",
        targetId: id,
        label: form.title,
        before: { title: form.title, answers: answered },
      });
      return files.map((file) => file.key!);
    });
  }
}
