import { DelayedJobs } from "../../../core/jobs/delayed-jobs";

/**
 * Leaves work for later to the API's own process. Its daily check finds what
 * a new copy has coming up; run here, the main demo's emails would be lost.
 */
export class IdleJobs extends DelayedJobs {
  async schedule(): Promise<void> {}
  handle(): void {}
}
