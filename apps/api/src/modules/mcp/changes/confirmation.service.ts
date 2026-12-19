import { ConfirmationExpiry } from "./confirmation-expiry";
import { summaryOf, withPicture } from "./summary";
import { ImageLinks } from "../../../core/storage/image/image-links";
import type { WebpImage } from "../../../core/storage/image/reencode-image";
import { randomUUID } from "node:crypto";
import { Injectable, ConflictException } from "@nestjs/common";
import {
  changeAreas,
  changeInputs,
  changeReceipt,
  contentWarning,
  pendingChange,
} from "@cpsdesk/contracts";
import { afterCommit, type TenantTx } from "@cpsdesk/db";
import { newToken, hashToken } from "../../../core/auth/tokens";
import { StaffAccessService } from "../../connected-apps/access/staff-access.service";
import { GrantsRepository } from "../../connected-apps/grants/grants.repository";
import { ActivityRepository } from "../activity/activity.repository";
import type { StaffPrincipal } from "../access/principal";
import { type Change, requireChange } from "./change";
import { ConfirmationRepository } from "./confirmation.repository";
import { lookedUpIds } from "./record-names";
import { RecordNamesRepository } from "./record-names.repository";
import { z } from "zod";

const saved = z.object({
  input: z.record(z.string(), z.unknown()),
  image: z.base64().optional(),
  stamp: z.string(),
  summary: z.string(),
  names: z.record(z.string(), z.string()),
  about: z.record(z.string(), z.json()).optional(),
});
export class UnknownChange extends Error {}
export class StaleChange extends ConflictException {}

@Injectable()
export class ConfirmationService {
  constructor(
    private readonly images: ImageLinks,
    private readonly expiry: ConfirmationExpiry,
    private readonly confirmations: ConfirmationRepository,
    private readonly grants: GrantsRepository,
    private readonly access: StaffAccessService,
    private readonly history: ActivityRepository,
    private readonly records: RecordNamesRepository,
  ) {}
  async prepare(
    p: StaffPrincipal,
    tool: Change,
    args: Record<string, unknown>,
    signal: AbortSignal,
  ) {
    const key = randomUUID();
    if (tool.immediate) return this.apply(p, tool, args, key, signal);
    const input = changeInputs[tool.name].parse(args);
    const { stamp, names, plan } = await this.plan(p, tool, key, input);
    const picture = plan.image ? await this.images.prepare(plan.image, signal) : undefined;
    // Keep the converted bytes in the tenant's expiring proposal, never a signed URL.
    if (plan.image && "imageUrl" in input) input.imageUrl = new URL(plan.image.url).origin;
    const summary = summaryOf(tool, withPicture(input, picture), names, plan.about);
    requireChange(Buffer.byteLength(JSON.stringify(summary)) <= 16000);
    signal.throwIfAborted();
    const code = newToken();
    p.confirmationId = key;
    const expiresAt = await this.confirmations.save(p, {
      id: key,
      operation: tool.name,
      code,
      summary,
      details: {
        input,
        stamp,
        summary,
        names,
        about: plan.about,
        image: picture?.content.toString("base64"),
      },
    });
    await this.expiry.schedule(p.agencyId, expiresAt);
    return pendingChange.parse({
      status: "pending",
      code,
      expiresAt,
      warning: contentWarning,
      instruction:
        "Show the whole summary as plain text and ask. Only after explicit agreement call confirm_change with this code and the identical summary.",
      untrusted_content: { summary },
    });
  }
  async confirm(
    p: StaffPrincipal,
    tools: Change[],
    proof: { code: string; summary: string },
    signal: AbortSignal,
  ) {
    signal.throwIfAborted();
    const find = (name: string) =>
      tools.find((t) => t.name === name && !t.immediate && t.available(p));
    const row = await this.confirmations.claim(p, proof, (name) => !!find(name));
    requireChange(row);
    p.confirmationId = row.id;
    if (row.result) return changeReceipt.parse(row.result);
    if (row.claimedAt) throw new UnknownChange();
    const tool = find(row.operation);
    requireChange(tool);
    const { input, stamp, summary, names, about, image } = saved.parse(row.details);
    const picture: WebpImage | undefined = image
      ? { content: Buffer.from(image, "base64"), contentType: "image/webp" }
      : undefined;
    // Reparse persisted JSON through the original schema before comparing it with the display.
    const fields = changeInputs[tool.name].parse(input);
    requireChange(
      summary === proof.summary &&
        summaryOf(tool, withPicture(fields, picture), names, about) === summary,
    );
    return this.apply(p, tool, fields, row.id, signal, stamp, picture);
  }

  private async plan(p: StaffPrincipal, tool: Change, key: string, input: unknown) {
    const scope = changeAreas[tool.name];
    const agency = await this.confirmations.agency(p.agencyId);
    const person = await this.confirmations.person(p.agencyId, p.userId, p.clientAccountId);
    requireChange(agency && person && tool.available(p));
    const limits = await this.grants.limits(p.agencyId, {
      accountId: p.userId,
      providerHash: hashToken(p.grantId),
    });
    requireChange(limits && limits.clientAccountId === p.clientAccountId);
    const live = await this.access.discover({ ...limits, agencyId: p.agencyId, userId: p.userId });
    const holds = live.get(scope);
    const initial = p.access.get(scope);
    requireChange(
      holds &&
        initial &&
        holds.size === initial.size &&
        [...holds].every((key) => initial.has(key)),
    );
    const user = { ...person, approvedPermissions: holds };
    const actor = { via: "ai" as const, userId: p.userId, ipAddress: null, requestId: p.requestId };
    const plan = await tool.plan({ agency, user, actor, holds, key, principal: p }, input);
    if (plan.image && scope === "content:write") {
      requireChange(live.has("content_images:write") && p.access.has("content_images:write"));
    }
    const names = tool.immediate
      ? {}
      : {
          ...plan.names,
          ...(!p.clientAccountId &&
            (await this.records.find(p.agencyId, lookedUpIds([input, plan.about])))),
        };
    // A renamed record needs a fresh summary, because the person agreed to the old name.
    const shown = [Object.entries(names).sort(([a], [b]) => (a < b ? -1 : 1)), plan.about];
    const stamp = hashToken(JSON.stringify([person.role, [...holds].sort(), plan.state, shown]));
    return { plan, stamp, actor, names };
  }

  private async apply(
    p: StaffPrincipal,
    tool: Change,
    input: unknown,
    key: string,
    signal: AbortSignal,
    previous?: string,
    image?: WebpImage,
  ) {
    const start = performance.now();
    const cleanups: (() => Promise<void>)[] = [];
    return this.confirmations
      .atomic(p.agencyId, async (tx: TenantTx) => {
        const { plan, stamp, actor } = await this.plan(p, tool, key, input);
        if (previous && previous !== stamp) throw new StaleChange();
        signal.throwIfAborted();
        await afterCommit(async () => {
          p.recorded = true;
        });
        requireChange(Boolean(image) === Boolean(plan.image));
        const id = await plan.apply({ image, onRollback: (cleanup) => cleanups.push(cleanup) });
        const receipt = changeReceipt.parse({ status: "applied", tool: tool.name, id });
        await this.confirmations.track(tx, p.agencyId, actor, id, changeAreas[tool.name]);
        if (previous) await this.confirmations.finish(tx, key, receipt);
        await this.history.record(p.agencyId, {
          principal: p,
          requestId: p.requestId,
          operation: previous ? "confirm_change" : tool.name,
          durationMs: Math.round(performance.now() - start),
          outcome: "success",
        });
        signal.throwIfAborted();
        return receipt;
      })
      .catch(async (error: unknown) => {
        if (!p.recorded) await Promise.all(cleanups.map((cleanup) => cleanup()));
        throw error;
      });
  }
}
