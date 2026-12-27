import { Injectable } from "@nestjs/common";
import { updateProjectSchema } from "@cpsdesk/contracts";
import { change, requireChange, type ChangeContext } from "../mcp/changes/change";
import { ProjectsService } from "./projects.service";

@Injectable()
export class ProjectDetailChanges {
  constructor(private readonly projects: ProjectsService) {}

  tools() {
    return [
      change(
        "create_project",
        "Create a project for a client. New members and the manager are notified.",
        async ({ agency, user, actor, key }, input) => {
          await this.projects.prepareCreate(agency.id, user, input);
          return {
            state: null,
            apply: async () => {
              const project = { ...input, idempotencyKey: key };
              return (await this.projects.create(agency.id, user, project, actor)).id;
            },
          };
        },
        (holds) => holds.has("projects.create"),
      ),
      change(
        "update_project",
        "Change a project's client, title, description, dates, status, progress, manager or members. Leave out what stays the same; memberIds replaces the whole list. New members and a new manager are notified.",
        async (ctx, { id, ...changes }) => {
          const { agency, user, actor } = ctx;
          const { record, current } = await this.current(ctx, id);
          const given = Object.entries(changes).filter(([, value]) => value !== undefined);
          requireChange(given.length);
          const merged = updateProjectSchema.safeParse({
            ...current,
            ...Object.fromEntries(given),
            version: record.project.version,
          });
          requireChange(merged.success);
          const input = merged.data;
          await this.projects.prepareUpdate(agency.id, user, id, input);
          return {
            state: [record.project.version, current],
            names: { [id]: record.project.title },
            about: {
              title: current.title,
              description: current.description,
              startDate: current.startDate,
              endDate: current.endDate,
              status: current.status,
              progress: current.progress,
              client: record.clientName,
              manager: record.managerName,
              members: record.members.map((member) => member.name),
            },
            apply: async () => (await this.projects.update(agency.id, user, id, input, actor)).id,
          };
        },
      ),
    ];
  }

  private async current({ agency, user }: ChangeContext, id: string) {
    const { record } = await this.projects.editable(agency.id, user, id);
    const { project, members } = record;
    const { title, description, startDate, endDate, status, progress } = project;
    return {
      record,
      current: {
        clientId: project.clientAccountId,
        title,
        description,
        startDate,
        endDate,
        status,
        progress,
        managerId: project.managerUserId,
        memberIds: members.map((member) => member.id),
      },
    };
  }
}
