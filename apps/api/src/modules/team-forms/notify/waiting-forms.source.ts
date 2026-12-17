import { Injectable } from "@nestjs/common";
import type { ShellCountSource, ShellViewer } from "../../shell/shell-counts";
import { TeamRepository } from "../team.repository";

@Injectable()
export class WaitingFormsSource implements ShellCountSource {
  readonly key = "teamForms";
  constructor(private readonly forms: TeamRepository) {}
  async count({ agencyId, user, holds }: ShellViewer) {
    if (user.kind !== "staff") return;
    const hasAccess =
      holds.has("pages.forms") || holds.has("team_forms.send") || holds.has("team_forms.responses");
    return this.forms.waiting(agencyId, user.id, hasAccess);
  }
}
