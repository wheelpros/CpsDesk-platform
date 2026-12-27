import { Injectable } from "@nestjs/common";
import { answerApprovalSchema, type ApprovalRound } from "@cpsdesk/contracts";
import { ApprovalService } from "../../content/approval/approval.service";
import { PostsService } from "../../content/posts/posts.service";
import { PhaseApprovalService } from "../../projects/phases/approval/phase-approval.service";
import { PhasesService } from "../../projects/phases/phases.service";
import { change, requireChange } from "../changes/change";

type Given = { answer: string; comment: string | null };

/** The answer, tied to the round and revision the client is shown before confirming. */
function answerTo(rounds: ApprovalRound[], given: Given) {
  const open = rounds.find((round) => round.outcome === null);
  requireChange(open);
  const answer = answerApprovalSchema.safeParse({
    ...given,
    roundId: open.id,
    revision: open.revision,
  });
  requireChange(answer.success);
  return { answer: answer.data, asked: { askedBy: open.askedBy, note: open.note } };
}

@Injectable()
export class ClientApprovalChanges {
  constructor(
    private readonly posts: PostsService,
    private readonly postApprovals: ApprovalService,
    private readonly phases: PhasesService,
    private readonly phaseApprovals: PhaseApprovalService,
  ) {}

  tools() {
    return [this.answerPost(), this.answerPhase()];
  }

  private answerPost() {
    return change(
      "answer_post_approval",
      "Approve a post you were asked about, or ask for changes with a comment. Read it with get_my_post first.",
      async ({ agency, user, actor }, { id, ...input }) => {
        const post = await this.posts.get(agency.id, user, id);
        requireChange(post.view === "client" && post.can.answer);
        const { answer, asked } = answerTo(post.rounds, input);
        return {
          state: post,
          names: { [id]: post.title },
          about: { ...asked, caption: post.caption },
          apply: async () =>
            (await this.postApprovals.answer(agency.id, user, id, answer, actor)).id,
        };
      },
    );
  }

  private answerPhase() {
    return change(
      "answer_phase_approval",
      "Approve a project phase you were asked about, or ask for changes with a comment. Read it with get_my_phase first.",
      async ({ agency, user, actor }, { projectId, id, ...input }) => {
        const phase = await this.phases.get(agency.id, user, projectId, id);
        requireChange(phase.view === "client" && phase.can.answer);
        const { answer, asked } = answerTo(phase.rounds, input);
        return {
          state: phase,
          names: { [id]: phase.title },
          about: { ...asked, description: phase.description },
          apply: async () => {
            await this.phaseApprovals.answer(agency.id, user, projectId, id, answer, actor);
            return id;
          },
        };
      },
    );
  }
}
