import { Injectable } from "@nestjs/common";
import { ClientRecordChanges } from "../../clients/clients.changes";
import { SignUpChanges } from "../../clients/sign-ups/sign-ups.changes";
import { PhaseNoteChanges } from "../../projects/phases/own-part/own-note.changes";
import { ProjectDetailChanges } from "../../projects/projects.changes";

/** The changes behind MCP_PAGE_TOOLS, page by page. */
@Injectable()
export class PageChanges {
  constructor(
    private readonly clients: ClientRecordChanges,
    private readonly signUps: SignUpChanges,
    private readonly projects: ProjectDetailChanges,
    private readonly phaseNotes: PhaseNoteChanges,
  ) {}

  tools() {
    return [this.clients, this.signUps, this.projects, this.phaseNotes].flatMap((page) =>
      page.tools(),
    );
  }
}
