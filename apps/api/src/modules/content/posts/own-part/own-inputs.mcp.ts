import { Injectable } from "@nestjs/common";
import {
  missingInputs,
  myPostInputsInput,
  myPostInputsOutput,
  postInputState,
  type StaffPost,
} from "@cpsdesk/contracts";
import { notFound } from "../../../../core/http/not-found";
import { StaffAccessService } from "../../../connected-apps/access/staff-access.service";
import { readTool } from "../../../mcp/registry/read-tool";
import { PostsService } from "../posts.service";

@Injectable()
export class PostInputReads {
  constructor(
    private readonly access: StaffAccessService,
    private readonly posts: PostsService,
  ) {}

  tools() {
    return [
      readTool(
        "get_my_post_inputs",
        "Read what you were asked to fill in on a post you work on: your inputs, the note that came with them, which are still missing and the caption and link as they are. An input lock means they are closed for now.",
        myPostInputsInput,
        myPostInputsOutput,
        async (p, { id }) => {
          const user = await this.access.person(p, "assigned_inputs:write");
          const post = await this.posts.get(p.agencyId, user, id);
          const part = post.view === "staff" && post.teammates.find((mate) => mate.id === user.id);
          if (post.view !== "staff" || !part) throw notFound();
          const { title, caption, link, inputLock } = post;
          return {
            ...{ id, title, caption, link, inputLock },
            assignmentNote: part.assignmentNote,
            given: part.inputs,
            missing: missingInputs(part.inputs, stateOf(post)),
          };
        },
        (holds) => holds.has("pages.content"),
      ),
    ];
  }
}

const stateOf = ({ caption, link, images, clientFiles, teamImages, teamFiles }: StaffPost) => {
  const files = { image: images, client: clientFiles, team_image: teamImages, team: teamFiles };
  const kinds = Object.keys(files) as (keyof typeof files)[];
  return postInputState({
    hasCaption: Boolean(caption),
    hasLink: Boolean(link),
    fileKinds: kinds.filter((kind) => files[kind].length),
  });
};
