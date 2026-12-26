import { Injectable, type OnModuleInit } from "@nestjs/common";
import { systemActor } from "../../../../core/audit/system-actor";
import { DelayedJobs } from "../../../../core/jobs/delayed-jobs";
import { GoingLiveSchedule } from "../../../../core/jobs/going-live-schedule";
import { ProjectNotifier } from "../../notify/project-notifier";
import { PhaseGoingLiveRepository } from "./phase-going-live.repository";

/** Tells the client a phase is ready to view: with the save that makes it live, or when its time comes. */
@Injectable()
export class PhaseGoingLiveService implements OnModuleInit {
  private readonly schedule: GoingLiveSchedule;

  constructor(
    jobs: DelayedJobs,
    private readonly phases: PhaseGoingLiveRepository,
    private readonly notifier: ProjectNotifier,
  ) {
    this.schedule = new GoingLiveSchedule(jobs, "phase-goes-live", {
      agencyIds: () => phases.agencyIds(),
      waiting: (...window) => phases.waiting(...window),
      announce: (agencyId, id) => this.announce(agencyId, id),
    });
  }

  onModuleInit(): Promise<void> {
    return this.schedule.start();
  }

  /** After a save: `announced` when that save was the one to make the phase live. */
  async saved(agencyId: string, phaseId: string, announced: boolean): Promise<void> {
    if (announced) return this.notifier.phaseLive(agencyId, phaseId);
    await this.schedule.schedule(agencyId, phaseId);
  }

  async announce(agencyId: string, phaseId: string): Promise<void> {
    if (await this.phases.claim(agencyId, phaseId, systemActor)) {
      await this.notifier.phaseLive(agencyId, phaseId);
    }
  }
}
