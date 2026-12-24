import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../../../mcp/changes/change";
import { PostsService } from "../posts.service";
import { OwnPartService } from "./own-part.service";

@Injectable()
export class PostNoteChanges {
  constructor(
    private readonly posts: PostsService,
    private readonly own: OwnPartService,
  ) {}

  tools() {
    return [
      change(
        "set_my_post_note",
        "Replace your work note on a post you are assigned to. Your team can read it. Null clears it.",
        async ({ agency, user, actor }, { id, workNote }) => {
          const post = await this.posts.get(agency.id, user, id);
          requireChange(post.view === "staff");
          const part = post.teammates.find((teammate) => teammate.id === user.id);
          requireChange(part && part.workNote !== workNote);
          return {
            state: part.workNote,
            names: { [id]: post.title },
            about: { currentNote: part.workNote },
            apply: async () => {
              await this.own.set(agency.id, user, id, { workNote }, actor);
              return id;
            },
          };
        },
        (holds) => holds.has("pages.content"),
      ),
    ];
  }
}
