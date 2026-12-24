import { Injectable } from "@nestjs/common";
import { ClientRecordChanges } from "../../clients/clients.changes";
import { SignUpChanges } from "../../clients/sign-ups/sign-ups.changes";

/** The changes behind MCP_PAGE_TOOLS, page by page. */
@Injectable()
export class PageChanges {
  constructor(
    private readonly clients: ClientRecordChanges,
    private readonly signUps: SignUpChanges,
  ) {}

  tools() {
    return [this.clients, this.signUps].flatMap((page) => page.tools());
  }
}
