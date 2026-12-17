import { Injectable } from "@nestjs/common";
import {
  CONTENT_TYPES,
  postListInput,
  postListOutput,
  readRecord,
  postOutput,
  noInput,
  postTypesOutput,
  teamInput,
  postTeamOutput,
} from "@cpsdesk/contracts";
import { isUuid, notFound } from "../../core/http/not-found";
import { pageFrom, pageOfItems } from "../../core/http/paging";
import { readTool } from "../mcp/registry/read-tool";
import { PostsService } from "./posts/posts.service";

@Injectable()
export class ContentReads {
  constructor(private readonly posts: PostsService) {}
  tools() {
    return [
      readTool(
        "list_content",
        "List visible posts. Use stage awaiting for posts waiting for the client.",
        postListInput,
        postListOutput,
        async (p, { clientId, ...q }, holds) => {
          if (clientId !== undefined && !isUuid(clientId)) return pageFrom([], 0, q.page);
          const { items, total } = await this.posts.listFor(
            p.agencyId,
            { kind: "staff", id: p.userId, holds },
            { ...q, client: clientId, sort: "newest" },
          );
          return pageFrom(items, total, q.page);
        },
      ),
      readTool(
        "get_content",
        "Read one visible post by ID, including its caption.",
        readRecord,
        postOutput,
        (p, q, holds) =>
          this.posts.getFor(p.agencyId, { kind: "staff", id: p.userId, holds }, q.id),
      ),
      readTool(
        "list_content_types",
        "List post types supported by the content planner.",
        noInput,
        postTypesOutput,
        async () => ({ types: CONTENT_TYPES }),
      ),
      readTool(
        "list_content_teammates",
        "List a post's teammates and their statuses by post ID.",
        teamInput,
        postTeamOutput,
        async (p, q, holds) => {
          const post = await this.posts.getFor(
            p.agencyId,
            { kind: "staff", id: p.userId, holds },
            q.id,
          );
          if (post.view !== "staff") throw notFound();
          return pageOfItems(post.teammates, q.page);
        },
      ),
    ];
  }
}
