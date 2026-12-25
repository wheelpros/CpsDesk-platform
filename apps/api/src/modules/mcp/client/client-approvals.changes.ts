import { Injectable } from "@nestjs/common";
import { answerApprovalSchema, isWholeAnswer, type ApprovalRound } from "@cpsdesk/contracts";
import { ApprovalService } from "../../content/approval/approval.service";
import { PostsService } from "../../content/posts/posts.service";
import { PhaseApprovalService } from "../../projects/phases/approval/phase-approval.service";
import { PhasesService } from "../../projects/phases/phases.service";
import { change, requireChange } from "../changes/change";

const askedIn = (rounds: ApprovalRound[]) => {
  const open = rounds.find((round) => round.outcome === null);
  return { askedBy: open?.askedBy ?? null, note: open?.note ?? null };
};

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
        requireChange(isWholeAnswer(input) && post.view === "client" && post.can.answer);
        return {
          state: post,
          names: { [id]: post.title },
          about: { ...askedIn(post.rounds), caption: post.caption },
          apply: async () => {
            const answer = answerApprovalSchema.parse(input);
            return (await this.postApprovals.answer(agency.id, user, id, answer, actor)).id;
          },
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
        requireChange(isWholeAnswer(input) && phase.view === "client" && phase.can.answer);
        return {
          state: phase,
          names: { [id]: phase.title },
          about: { ...askedIn(phase.rounds), description: phase.description },
          apply: async () => {
            const answer = answerApprovalSchema.parse(input);
            await this.phaseApprovals.answer(agency.id, user, projectId, id, answer, actor);
            return id;
          },
        };
      },
    );
  }
}
