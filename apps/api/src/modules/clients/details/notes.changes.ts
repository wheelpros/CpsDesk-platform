import { Injectable } from "@nestjs/common";
import { change } from "../../mcp/changes/change";
import { CompanyDirectoryService } from "../directory/company-directory.service";
import { ClientDetailsService } from "./client-details.service";

@Injectable()
export class NoteChanges {
  constructor(
    private readonly directory: CompanyDirectoryService,
    private readonly details: ClientDetailsService,
  ) {}
  tools() {
    return [
      change(
        "save_my_client_note",
        "Replace your private client note. An empty note clears it.",
        async ({ agency, user, actor, holds }, { id, body }) => {
          const viewer = { kind: "staff" as const, id: user.id, holds };
          const state = await this.directory.noteSnapshot(agency.id, viewer, id);
          return {
            state,
            names: { [state.company.id]: state.company.name },
            apply: async () => {
              await this.details.saveNote(agency.id, user, id, body, actor);
              return id;
            },
          };
        },
      ),
    ];
  }
}
