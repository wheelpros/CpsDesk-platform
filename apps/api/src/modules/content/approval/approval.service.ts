import { ConflictException, ForbiddenException, Injectable } from "@nestjs/common";
import type { AnswerApproval, AskApproval, Post } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { notFound } from "../../../core/http/not-found";
import { ClientsService } from "../../clients/clients.service";
import { canAnswer, canAskApproval } from "../content-rules";
import { ContentViewerService } from "../content-viewer";
import { openRoundOf } from "../posts/post-view";
import { factsOf, PostsService } from "../posts/posts.service";
import { ApprovalNotifier } from "../notify/approval-notifier";
import { ApprovalRepository, type ApprovalOutcome } from "./approval.repository";

/**
 * Client approval. It is tracked beside the post's status and never moves
 * it: an approved post still needs a publisher to schedule it.
 */
@Injectable()
export class ApprovalService {
  constructor(
    private readonly viewers: ContentViewerService,
    private readonly posts: PostsService,
    private readonly clients: ClientsService,
    private readonly approvals: ApprovalRepository,
    private readonly notifier: ApprovalNotifier,
  ) {}

  async ask(
    agencyId: string,
    user: UserRow,
    postId: string,
    input: AskApproval,
    actor: Actor,
  ): Promise<Post> {
    const { clientAccountId } = await this.askable(agencyId, user, postId);
    const askedUserId = await this.clients.approver(agencyId, clientAccountId, input.memberId);
    settle(
      await this.approvals.ask(agencyId, postId, { note: input.note, askedUserId }, actor),
      "This post is already waiting for the client",
    );
    await this.notifier.asked(agencyId, postId, user);
    return this.posts.get(agencyId, user, postId);
  }

  async withdraw(agencyId: string, user: UserRow, postId: string, actor: Actor): Promise<Post> {
    await this.askable(agencyId, user, postId);
    settle(
      await this.approvals.withdraw(agencyId, postId, actor),
      "This post isn't waiting for the client",
    );
    return this.posts.get(agencyId, user, postId);
  }

  async answer(
    agencyId: string,
    user: UserRow,
    postId: string,
    input: AnswerApproval,
    actor: Actor,
  ): Promise<Post> {
    const viewer = await this.viewers.client(agencyId, user);
    const record = await this.posts.visible(agencyId, viewer, postId);
    if (
      record.post.approval === "pending" &&
      !canAnswer(viewer, record.post, openRoundOf(record)?.round)
    ) {
      throw new ForbiddenException("Someone else on your team was asked to answer");
    }
    settle(
      await this.approvals.answer(agencyId, postId, viewer.clientAccountId, input, actor),
      "Someone already answered, or the team took the request back",
    );
    await this.notifier.answered(agencyId, postId, input.answer, user);
    return this.posts.get(agencyId, user, postId);
  }

  private async askable(
    agencyId: string,
    user: UserRow,
    postId: string,
  ): Promise<{ clientAccountId: string }> {
    const viewer = await this.viewers.staff(agencyId, user);
    const record = await this.posts.visible(agencyId, viewer, postId);
    const { clientAccountId } = record.post;
    if (!clientAccountId || !canAskApproval(viewer, factsOf(record))) {
      throw new ForbiddenException("You can't ask for approval on this post");
    }
    return { clientAccountId };
  }
}

function settle(outcome: ApprovalOutcome, conflict: string) {
  if (outcome === "gone") throw notFound();
  if (outcome === "conflict") throw new ConflictException(conflict);
}
