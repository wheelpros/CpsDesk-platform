import { Injectable, type OnModuleInit } from "@nestjs/common";
import { systemActor } from "../../../core/audit/system-actor";
import { DelayedJobs } from "../../../core/jobs/delayed-jobs";
import { GoingLiveSchedule } from "../../../core/jobs/going-live-schedule";
import { PublishedNotifier } from "../notify/published-notifier";
import { PostGoingLiveRepository } from "./post-going-live.repository";

/** Tells the client a post of theirs is live: with the save that makes it so, or when its time comes. */
@Injectable()
export class PostGoingLiveService implements OnModuleInit {
  private readonly schedule: GoingLiveSchedule;

  constructor(
    jobs: DelayedJobs,
    private readonly posts: PostGoingLiveRepository,
    private readonly notifier: PublishedNotifier,
  ) {
    this.schedule = new GoingLiveSchedule(jobs, "post-goes-live", {
      agencyIds: () => posts.agencyIds(),
      waiting: (...window) => posts.waiting(...window),
      announce: (agencyId, id) => this.announce(agencyId, id),
    });
  }

  onModuleInit(): Promise<void> {
    return this.schedule.start();
  }

  /** After a save: `announced` when that save was the one to make the post live. */
  async saved(agencyId: string, postId: string, announced: boolean): Promise<void> {
    if (announced) return this.notifier.published(agencyId, postId);
    await this.schedule.schedule(agencyId, postId);
  }

  async announce(agencyId: string, postId: string): Promise<void> {
    if (await this.posts.claim(agencyId, postId, systemActor)) {
      await this.notifier.published(agencyId, postId);
    }
  }
}
