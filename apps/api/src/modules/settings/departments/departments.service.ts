import { ConflictException, Injectable } from "@nestjs/common";
import type { Department, DepartmentList } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import { isUuid, notFound } from "../../../core/http/not-found";
import { DepartmentsRepository, type DepartmentWrite } from "./departments.repository";

/** Departments are archived, never deleted, so past reports keep theirs. */
@Injectable()
export class DepartmentsService {
  constructor(private readonly departments: DepartmentsRepository) {}

  async list(agencyId: string): Promise<DepartmentList> {
    return { items: await this.departments.list(agencyId) };
  }

  async create(agencyId: string, name: string, actor: Actor): Promise<Department> {
    return settled(await this.departments.create(agencyId, name, actor));
  }

  async rename(agencyId: string, id: string, name: string, actor: Actor): Promise<Department> {
    if (!isUuid(id)) throw notFound();
    return settled(await this.departments.rename(agencyId, id, name, actor));
  }

  async setArchived(
    agencyId: string,
    id: string,
    archived: boolean,
    actor: Actor,
  ): Promise<Department> {
    const department = isUuid(id)
      ? await this.departments.setArchived(agencyId, id, archived, actor)
      : null;
    if (!department) throw notFound();
    return department;
  }
}

function settled(result: DepartmentWrite): Department {
  if (result === "taken") throw new ConflictException("name: A department already has this name");
  if (!result) throw notFound();
  return result;
}
