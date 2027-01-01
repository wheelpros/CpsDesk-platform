import { Injectable } from "@nestjs/common";
import { filledTexts, replacedTexts } from "../../../assignments/own-texts";
import { change, requireChange } from "../../../mcp/changes/change";
import { cleanCaption } from "../clean-caption";
import { PostsService } from "../posts.service";
import { OwnPartService } from "./own-part.service";

@Injectable()
export class PostInputChanges {
  constructor(
    private readonly posts: PostsService,
    private readonly own: OwnPartService,
  ) {}

  tools() {
    return [
      change(
        "fill_my_post_inputs",
        "Write the caption or the link you were asked to fill in on a post. get_my_post_inputs says which are yours and what is there now. Files are added in the portal.",
        async ({ agency, user, actor }, { id, caption, link }) => {
          const post = await this.posts.get(agency.id, user, id);
          requireChange(post.view === "staff");
          const part = post.teammates.find((teammate) => teammate.id === user.id);
          requireChange(part);
          const wanted = { caption: caption && cleanCaption(caption), link };
          const texts = filledTexts({ given: part.inputs, lock: post.inputLock }, post, wanted);
          requireChange(texts);
          return {
            state: texts,
            names: { [id]: post.title },
            about: { replaces: replacedTexts(texts) },
            apply: async () => {
              await this.own.fill(agency.id, user, id, texts, actor);
              return id;
            },
          };
        },
        (holds) => holds.has("pages.content"),
      ),
    ];
  }
}
