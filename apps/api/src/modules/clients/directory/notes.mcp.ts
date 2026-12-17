import { Injectable } from "@nestjs/common";
import { noteOutput, readRecord } from "@cpsdesk/contracts";
import { readTool } from "../../mcp/registry/read-tool";
import { CompanyDirectoryService } from "./company-directory.service";

@Injectable()
export class NoteReads {
  constructor(private readonly directory: CompanyDirectoryService) {}
  tools() {
    return [
      readTool(
        "get_my_client_note",
        "Read only your own private note for a visible client by ID.",
        readRecord,
        noteOutput,
        (p, q, holds) =>
          this.directory.myNote(p.agencyId, { kind: "staff", id: p.userId, holds }, q.id),
      ),
    ];
  }
}
