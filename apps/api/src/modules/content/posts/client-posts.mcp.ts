import { Injectable } from "@nestjs/common";
import { clientPostInput, clientPostOutput } from "@cpsdesk/contracts";
import { ClientPersonService } from "../../mcp/client/client-person";
import { readTool } from "../../mcp/registry/read-tool";
import { PostsService } from "./posts.service";

@Injectable()
export class ClientPostReads {
  constructor(
    private readonly people: ClientPersonService,
    private readonly posts: PostsService,
  ) {}

  tools() {
    return [
      readTool(
        "get_my_post",
        "Read a post your company can see, with its caption and what was asked about it.",
        clientPostInput,
        clientPostOutput,
        async (p, { id }) => this.posts.get(p.agencyId, await this.people.of(p), id),
      ),
    ];
  }
}
