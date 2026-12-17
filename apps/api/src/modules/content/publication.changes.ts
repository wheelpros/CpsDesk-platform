import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../mcp/changes/change";
import { PostsService } from "./posts/posts.service";

@Injectable()
export class PublicationChanges {
  constructor(private readonly posts: PostsService) {}
  tools() {
    return [
      change(
        "publish_content",
        "Publish this draft now. A null client ID makes it visible to all clients.",
        async ({ agency, user, actor }, { id, title, clientId }) => {
          const post = await this.posts.get(agency.id, user, id);
          requireChange(
            post.view === "staff" &&
              post.can.publish &&
              !post.published &&
              post.title === title &&
              (post.client?.id ?? null) === clientId,
          );
          const { type, shape, platform, caption, link, priority, dueDate, notes, version } = post;
          return {
            state: post,
            names: { [post.id]: post.title },
            apply: async () =>
              (
                await this.posts.update(
                  agency.id,
                  user,
                  id,
                  {
                    title,
                    clientId,
                    type,
                    shape,
                    platform,
                    caption,
                    link,
                    priority,
                    dueDate,
                    notes,
                    version,
                    date: null,
                    time: null,
                    publishNow: true,
                    teammates: post.teammates.map((t) => ({ userId: t.id })),
                  },
                  actor,
                )
              ).id,
          };
        },
      ),
    ];
  }
}
