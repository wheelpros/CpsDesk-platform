import { ConfirmationExpiry } from "./confirmation-expiry";
import { summaryOf } from "./summary";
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
  stamp: z.string(),
  summary: z.string(),
  names: z.record(z.string(), z.string()),
  about: z.record(z.string(), z.union([z.string(), z.array(z.string()), z.null()])).optional(),
});
export class UnknownChange extends Error {}
export class StaleChange extends ConflictException {}

@Injectable()
export class ConfirmationService {
  constructor(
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
    const summary = summaryOf(tool, input, names, plan.about);
    requireChange(Buffer.byteLength(JSON.stringify(summary)) <= 16000);
    signal.throwIfAborted();
    const code = newToken();
    p.confirmationId = key;
    const expiresAt = await this.confirmations.save(p, {
      id: key,
      operation: tool.name,
      code,
      summary,
      details: { input, stamp, summary, names, about: plan.about },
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
    const { input, stamp, summary, names, about } = saved.parse(row.details);
    // Reparse persisted JSON through the original schema before comparing it with the display.
    const fields = changeInputs[tool.name].parse(input);
    requireChange(summary === proof.summary && summaryOf(tool, fields, names, about) === summary);
    return this.apply(p, tool, fields, row.id, signal, stamp);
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
  ) {
    const start = performance.now();
    return this.confirmations.atomic(p.agencyId, async (tx: TenantTx) => {
      const { plan, stamp, actor } = await this.plan(p, tool, key, input);
      if (previous && previous !== stamp) throw new StaleChange();
      signal.throwIfAborted();
      await afterCommit(async () => {
        p.recorded = true;
      });
      const id = await plan.apply();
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
    });
  }
}
