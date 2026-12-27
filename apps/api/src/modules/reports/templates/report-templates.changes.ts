import { Injectable } from "@nestjs/common";
import type { Permission } from "@cpsdesk/permissions";
import { change, requireChange, type ChangeContext } from "../../mcp/changes/change";
import { ReportTemplatesService } from "./report-templates.service";

const mayKeep = (holds: ReadonlySet<Permission>) => holds.has("reports.create");

@Injectable()
export class ReportTemplateChanges {
  constructor(private readonly templates: ReportTemplatesService) {}

  tools() {
    return [this.save(), this.delete()];
  }

  private save() {
    return change(
      "save_report_template",
      "Add a report template, or replace the name and activities of the one with this id.",
      async (ctx, { id, ...input }) => {
        const { agency, user, actor } = ctx;
        if (!id) {
          return {
            state: null,
            apply: async () => (await this.templates.create(agency.id, user, input, actor)).id,
          };
        }
        const { name, version } = await this.template(ctx, id);
        return {
          state: version,
          names: { [id]: name },
          apply: async () => {
            await this.templates.update(agency.id, user, id, { ...input, version }, actor);
            return id;
          },
        };
      },
      mayKeep,
    );
  }

  private delete() {
    return change(
      "delete_report_template",
      "Delete a report template. Reports made from it stay.",
      async (ctx, { id }) => {
        const { agency, user, actor } = ctx;
        const { name, version } = await this.template(ctx, id);
        return {
          state: version,
          names: { [id]: name },
          apply: async () => {
            await this.templates.delete(agency.id, user, id, actor);
            return id;
          },
        };
      },
      mayKeep,
    );
  }

  private async template({ agency, user }: ChangeContext, id: string) {
    const { items } = await this.templates.list(agency.id, user);
    const template = items.find((item) => item.id === id);
    requireChange(template);
    return template;
  }
}
