import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  eq,
  phaseAssignmentEvents,
  phaseAssignments,
  projectPhases,
  recordAudit,
  storedFiles,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../../core/database/database.module";
import { reviewedPartChanged } from "../../../approvals/approval-flow.repository";
import {
  planOwnPart,
  type OwnPartChange,
  type OwnPartPlan,
  type OwnPartRefusal,
} from "../../../assignments/own-part";
import { ownPartEvents } from "../../../assignments/own-part-events";
import { phaseInputLock } from "../../project-rules";
import { phaseIsLive } from "../../project-scope";
import { phaseApprovalStore } from "../approval/phase-approval-store.repository";
import { recomputeCompletion } from "../phase-completion.repository";
import type { PhaseRow } from "../phases.repository";
import { phaseInputsWithFiles } from "./phase-input-state";

type PhaseText = "description" | "link";
export type PhasePartChange = OwnPartChange<PhaseText>;

/** A teammate's own part of a phase: the inputs they were given, their progress, estimate and note. */
@Injectable()
export class OwnAssignmentRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Null once saved, or why it wasn't. The phase is locked first, like every other save of it. */
  async save(
    agencyId: string,
    phaseId: string,
    userId: string,
    change: PhasePartChange,
    actor: Actor,
  ): Promise<OwnPartRefusal | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [found] = await tx
        .select({ phase: projectPhases, isLive: phaseIsLive })
        .from(projectPhases)
        .where(eq(projectPhases.id, phaseId))
        .for("update");
      const isOwnPart = and(
        eq(phaseAssignments.phaseId, phaseId),
        eq(phaseAssignments.userId, userId),
      );
      const [part] = await tx.select().from(phaseAssignments).where(isOwnPart).for("update");
      if (!found || !part) return { refusal: "not_assigned" };
      const { phase, isLive } = found;
      const filePurposes = await filePurposesOf(tx, phaseId);
      const item = {
        lock: phaseInputLock({ approval: phase.approval, isLive }),
        texts: { description: phase.description ?? "", link: phase.link },
        state: ({ description, link }: Record<PhaseText, string | null>) =>
          phaseInputsWithFiles({
            hasDescription: Boolean(description),
            hasLink: Boolean(link),
            filePurposes,
          }),
      };
      const plan = planOwnPart(part, item, change);
      if ("refusal" in plan) return plan;
      await writeTexts(tx, phase, plan.texts);
      if (Object.keys(plan.work).length) {
        await tx
          .update(phaseAssignments)
          .set({ ...plan.work, updatedAt: new Date() })
          .where(isOwnPart);
      }
      const { status } = plan.work;
      if (status) {
        await tx.insert(phaseAssignmentEvents).values({ agencyId, phaseId, userId, status });
        await recomputeCompletion(tx, phaseId);
      }
      for (const event of ownPartEvents("phase", part, plan)) {
        await recordAudit(tx, agencyId, actor, {
          ...event,
          targetType: "phase",
          targetId: phaseId,
        });
      }
      return null;
    });
  }
}

async function filePurposesOf(tx: TenantTx, phaseId: string) {
  const rows = await tx
    .selectDistinct({ purpose: storedFiles.purpose })
    .from(storedFiles)
    .where(eq(storedFiles.phaseId, phaseId));
  return rows.map((row) => row.purpose);
}

/** A new version, so a whole-phase save opened before it is told to reload. */
async function writeTexts(
  tx: TenantTx,
  phase: PhaseRow,
  { description, link }: OwnPartPlan<PhaseText>["texts"],
) {
  if (description === undefined && link === undefined) return;
  await tx
    .update(projectPhases)
    .set({
      description: description ?? phase.description,
      link: link === undefined ? phase.link : link,
      version: phase.version + 1,
      lastSaveKey: null,
      updatedAt: new Date(),
    })
    .where(eq(projectPhases.id, phase.id));
  await reviewedPartChanged(tx, phaseApprovalStore, phase.id);
}
