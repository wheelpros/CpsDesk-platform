import { BadRequestException, Injectable } from "@nestjs/common";
import type { PhaseTeamOptions } from "@cpsdesk/contracts";
import { ProjectPeopleRepository } from "../project-people.repository";
import { ProjectsService } from "../projects.service";
import type { ProjectRecord } from "../projects.repository";
import type { TeammateValues } from "./phase-teammates.repository";

type Role = PhaseTeamOptions["people"][number]["role"];

/** Who may work on a project's phases: the project's people, its acting manager included. */
@Injectable()
export class PhaseTeamService {
  constructor(
    private readonly projects: ProjectsService,
    private readonly people: ProjectPeopleRepository,
  ) {}

  async options(agencyId: string, project: ProjectRecord): Promise<PhaseTeamOptions> {
    const pool = await this.pool(agencyId, project);
    return {
      people: pool.map(({ id, name, role }) => ({ id, name, role: (role ?? "admin") as Role })),
    };
  }

  /**
   * Teammates come from the project's people: anyone else would be
   * told about a phase they can't open, and it could never complete. Who is
   * already on the phase may stay.
   */
  async check(
    agencyId: string,
    project: ProjectRecord,
    wanted: readonly TeammateValues[],
    already: readonly string[],
  ): Promise<TeammateValues[]> {
    const unique = [...new Map(wanted.map((t) => [t.userId, t])).values()];
    const newcomers = unique.filter((t) => !already.includes(t.userId));
    if (!newcomers.length) return unique;
    const pool = new Set((await this.pool(agencyId, project)).map((person) => person.id));
    if (newcomers.some((t) => !pool.has(t.userId))) {
      throw new BadRequestException("teammates: only the project's people can work on its phases");
    }
    return unique;
  }

  private async pool(agencyId: string, project: ProjectRecord) {
    const manager = await this.projects.actingManagerId(agencyId, project.project);
    return this.people.phasePool(agencyId, project.project, manager);
  }
}
