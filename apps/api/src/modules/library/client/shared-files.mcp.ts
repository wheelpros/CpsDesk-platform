import { Injectable } from "@nestjs/common";
import { myFilesInput, myFilesOutput } from "@cpsdesk/contracts";
import { ClientPersonService } from "../../mcp/client/client-person";
import { readTool } from "../../mcp/registry/read-tool";
import { SharedFilesService } from "./shared-files.service";

@Injectable()
export class SharedFileReads {
  constructor(
    private readonly people: ClientPersonService,
    private readonly shared: SharedFilesService,
  ) {}

  tools() {
    return [
      readTool(
        "list_my_files",
        "List the files shared with your company by name. Their contents stay in the portal.",
        myFilesInput,
        myFilesOutput,
        async (p, { search, ...query }) => {
          const { items, total, page, pageSize } = await this.shared.page(
            p.agencyId,
            await this.people.of(p),
            { ...query, q: search, sort: "newest" },
          );
          return { items, total, page, pageSize };
        },
      ),
    ];
  }
}
