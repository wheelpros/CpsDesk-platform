import { Inject, Injectable } from "@nestjs/common";
import type { ShellCounts } from "@cpsdesk/contracts";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { PermissionService } from "../../core/permissions/permission.service";
import { SHELL_COUNT_SOURCES, type ShellCountSource } from "./shell-counts";

@Injectable()
export class ShellService {
  constructor(
    @Inject(SHELL_COUNT_SOURCES) private readonly sources: readonly ShellCountSource[],
    @Inject(PermissionService) private readonly permissions: Pick<PermissionService, "held">,
  ) {}

  /** The menu's badge numbers for one person: only the counts they may see. */
  async counts(agencyId: string, user: UserRow): Promise<ShellCounts> {
    const holds = new Set(await this.permissions.held(agencyId, user));
    const viewer = { agencyId, user, holds };
    const answers = await Promise.all(
      this.sources.map(async (source) => [source.key, await source.count(viewer)] as const),
    );
    return Object.fromEntries(answers.filter(([, count]) => count !== undefined));
  }
}
