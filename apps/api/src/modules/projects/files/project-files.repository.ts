import { Inject, Injectable } from "@nestjs/common";
import { PHASE_FILE_LIMIT } from "@cpsdesk/contracts";
import {
  and,
  eq,
  projectPhases,
  projects,
  recordAudit,
  storedFiles,
  withTenant,
  type Actor,
  type Db,
  type FilePurpose,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { PutResult } from "../../../core/storage/storage.service";
import { reviewedPartChanged } from "../../approvals/approval-flow.repository";
import { phaseApprovalStore } from "../phases/approval/phase-approval-store.repository";
import { phaseScope, projectScope } from "../project-scope";
import type { ProjectViewer } from "../project-viewer";
import { CLIENT_FILE_PURPOSES } from "./project-file-purposes";

export type StoredFileRow = typeof storedFiles.$inferSelect;

export interface NewFile extends PutResult {
  projectId: string;
  phaseId: string | null;
  purpose: FilePurpose;
  name: string;
  contentType: string;
}

/** Added, or why not. A replaced cover or image hands back the old object's key. */
export type AddOutcome =
  { kind: "added"; replacedKey: string | null } | { kind: "full" } | { kind: "gone" };

/** One cover per phase and one image per project; the lists hold PHASE_FILE_LIMIT each. */
const SINGLE: readonly FilePurpose[] = ["phase_cover", "project_image"];

/** stored_files rows of projects and phases. */
@Injectable()
export class ProjectFilesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * Records an uploaded file. The owner row is locked first, so two uploads at
   * once can't both take the fifth place or both become the cover.
   */
  async add(agencyId: string, file: NewFile, actor: Actor): Promise<AddOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      if (!(await lockOwner(tx, file))) return { kind: "gone" };
      let replacedKey: string | null = null;
      const sameKind = await tx
        .select({ id: storedFiles.id, key: storedFiles.storageKey })
        .from(storedFiles)
        .where(ownedBy(file.projectId, file.phaseId, file.purpose));
      if (SINGLE.includes(file.purpose)) {
        replacedKey = sameKind[0]?.key ?? null;
        if (sameKind[0]) await tx.delete(storedFiles).where(eq(storedFiles.id, sameKind[0].id));
      } else if (sameKind.length >= PHASE_FILE_LIMIT) {
        return { kind: "full" };
      }
      const [row] = await tx
        .insert(storedFiles)
        .values({
          agencyId,
          projectId: file.projectId,
          phaseId: file.phaseId,
          purpose: file.purpose,
          name: file.name,
          contentType: file.contentType,
          sizeBytes: file.sizeBytes,
          sha256: file.sha256,
          storageKey: file.key,
          createdBy: actor.userId,
        })
        .returning({ id: storedFiles.id });
      await markEdited(tx, file);
      await recordAudit(tx, agencyId, actor, {
        action: "file.added",
        targetType: file.phaseId ? "phase" : "project",
        targetId: file.phaseId ?? file.projectId,
        after: { fileId: row!.id, purpose: file.purpose, name: file.name, size: file.sizeBytes },
      });
      return { kind: "added", replacedKey };
    });
  }

  /** Removes one file of the owner; returns its object key to erase after the commit. */
  async remove(
    agencyId: string,
    owner: { projectId: string; phaseId: string | null },
    match: { id?: string; purpose?: FilePurpose },
    actor: Actor,
  ): Promise<string | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [removed] = await tx
        .delete(storedFiles)
        .where(
          and(
            eq(storedFiles.projectId, owner.projectId),
            owner.phaseId ? eq(storedFiles.phaseId, owner.phaseId) : undefined,
            match.id ? eq(storedFiles.id, match.id) : undefined,
            match.purpose ? eq(storedFiles.purpose, match.purpose) : undefined,
          ),
        )
        .returning();
      if (!removed) return null;
      await markEdited(tx, removed);
      await recordAudit(tx, agencyId, actor, {
        action: "file.removed",
        targetType: removed.phaseId ? "phase" : "project",
        targetId: removed.phaseId ?? removed.projectId,
        before: { fileId: removed.id, purpose: removed.purpose, name: removed.name },
      });
      return removed.storageKey;
    });
  }

  /**
   * A file, if the viewer may open it: its project is in their scope and, for
   * a phase's file, the phase is one they may see. Clients reach only
   * the project image, a live phase's cover and its files for the client.
   */
  async findVisible(
    agencyId: string,
    viewer: ProjectViewer,
    id: string,
  ): Promise<StoredFileRow | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [file] = await tx
        .select({ file: storedFiles })
        .from(storedFiles)
        .innerJoin(projects, eq(projects.id, storedFiles.projectId))
        .leftJoin(projectPhases, eq(projectPhases.id, storedFiles.phaseId))
        .where(and(eq(storedFiles.id, id), projectScope(viewer)));
      if (!file) return null;
      if (!file.file.phaseId) return file.file;
      if (viewer.kind === "client" && !CLIENT_FILE_PURPOSES.includes(file.file.purpose)) {
        return null;
      }
      const [phase] = await tx
        .select({ id: projectPhases.id })
        .from(projectPhases)
        .innerJoin(projects, eq(projects.id, projectPhases.projectId))
        .where(and(eq(projectPhases.id, file.file.phaseId), phaseScope(viewer)));
      return phase ? file.file : null;
    });
  }
}

function ownedBy(projectId: string, phaseId: string | null, purpose: FilePurpose) {
  return and(
    eq(storedFiles.projectId, projectId),
    phaseId ? eq(storedFiles.phaseId, phaseId) : undefined,
    eq(storedFiles.purpose, purpose),
  );
}

/** Changing something the client approved means the approval no longer covers the phase. */
async function markEdited(
  tx: TenantTx,
  { phaseId, purpose }: { phaseId: string | null; purpose: FilePurpose },
) {
  if (!phaseId || !CLIENT_FILE_PURPOSES.includes(purpose)) return;
  await reviewedPartChanged(tx, phaseApprovalStore, phaseId);
}

async function lockOwner(tx: TenantTx, file: NewFile): Promise<boolean> {
  const rows = file.phaseId
    ? await tx
        .select({ id: projectPhases.id })
        .from(projectPhases)
        .where(and(eq(projectPhases.id, file.phaseId), eq(projectPhases.projectId, file.projectId)))
        .for("update")
    : await tx
        .select({ id: projects.id })
        .from(projects)
        .where(eq(projects.id, file.projectId))
        .for("update");
  return rows.length > 0;
}
