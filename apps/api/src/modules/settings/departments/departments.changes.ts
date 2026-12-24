import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../../mcp/changes/change";
import { DepartmentsService } from "./departments.service";

@Injectable()
export class DepartmentChanges {
  constructor(private readonly departments: DepartmentsService) {}

  tools() {
    return [this.save(), this.setArchived()];
  }

  private save() {
    return change(
      "save_department",
      "Add a department, or rename the one with this id.",
      async ({ agency, actor }, { id, name }) => {
        const { items } = await this.departments.list(agency.id);
        const taken = items.find((item) => item.name.toLowerCase() === name.toLowerCase());
        requireChange(!taken || (taken.id === id && taken.name !== name));
        if (!id) {
          return {
            state: null,
            apply: async () => (await this.departments.create(agency.id, name, actor)).id,
          };
        }
        const department = items.find((item) => item.id === id);
        requireChange(department);
        return {
          state: department.name,
          names: { [id]: department.name },
          apply: async () => (await this.departments.rename(agency.id, id, name, actor)).id,
        };
      },
    );
  }

  private setArchived() {
    return change(
      "set_department_archived",
      "Archive a department or bring it back. People in it stay in it.",
      async ({ agency, actor }, { id, archived }) => {
        const { items } = await this.departments.list(agency.id);
        const department = items.find((item) => item.id === id);
        requireChange(department && department.archived !== archived);
        return {
          state: department,
          names: { [id]: department.name },
          about: { people: String(department.people) },
          apply: async () =>
            (await this.departments.setArchived(agency.id, id, archived, actor)).id,
        };
      },
    );
  }
}
