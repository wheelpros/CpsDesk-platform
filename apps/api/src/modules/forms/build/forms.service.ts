import { ForbiddenException, Injectable } from "@nestjs/common";
import type {
  CreateForm,
  FormClients,
  FormDetail,
  FormPage,
  FormsQuery,
  UpdateForm,
} from "@cpsdesk/contracts";
import { afterCommit, type Actor, type AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { StorageService } from "../../../core/storage/storage.service";
import { formChanged } from "../form-errors";
import { statusAfterSaving } from "../form-rules";
import { FormsViewerService, type StaffFormsViewer } from "../forms-viewer";
import { FormNotifier } from "../notify/form-notifier";
import { FormDeletionRepository } from "./form-deletion.repository";
import { FormWritesRepository } from "./form-writes.repository";
import { FormsRepository } from "./forms.repository";

/** The staff Forms page: finding forms, building them, editing them and taking them back. */
@Injectable()
export class FormsService {
  constructor(
    private readonly viewers: FormsViewerService,
    private readonly forms: FormsRepository,
    private readonly writes: FormWritesRepository,
    private readonly deletion: FormDeletionRepository,
    private readonly notifier: FormNotifier,
    private readonly storage: StorageService,
  ) {}

  async page(agencyId: string, user: UserRow, query: FormsQuery): Promise<FormPage> {
    const viewer = await this.viewers.staff(agencyId, user);
    return this.listFor(agencyId, viewer, query);
  }
  async listFor(
    agencyId: string,
    viewer: StaffFormsViewer,
    query: FormsQuery,
    responsesOnly = false,
  ) {
    const { items, total, ...summary } = await this.forms.page(
      agencyId,
      viewer,
      query,
      responsesOnly,
    );
    return { ...pageFrom(items, total, query.page), ...summary };
  }

  async clients(agencyId: string, user: UserRow): Promise<FormClients> {
    const viewer = await this.viewers.staff(agencyId, user);
    return { items: await this.forms.clientsInScope(agencyId, viewer) };
  }

  async open(agencyId: string, user: UserRow, id: string): Promise<FormDetail> {
    const viewer = await this.viewers.staff(agencyId, user);
    return this.visible(agencyId, viewer, id);
  }

  /** Connected app drafts always wait for review. They never reach clients or trigger delivery. */
  async saveDraft(
    agencyId: string,
    user: UserRow,
    input: CreateForm,
    actor: Actor,
    existing?: { id: string; version: number },
  ) {
    const viewer = await this.viewers.staff(agencyId, user);
    if (!existing) {
      const id = await this.writes.create(agencyId, viewer, input, "review", actor);
      if (!id) throw notFound();
      return id;
    }
    const form = await this.visible(agencyId, viewer, existing.id);
    refuseUnless(form, "edit");
    if (form.released) throw formChanged();
    const removed = await this.writes.update(
      agencyId,
      viewer,
      existing.id,
      { ...input, version: existing.version },
      "review",
      actor,
    );
    if (!removed) throw notFound();
    return existing.id;
  }

  async create(
    agency: AgencyRow,
    user: UserRow,
    input: CreateForm,
    actor: Actor,
  ): Promise<FormDetail> {
    const viewer = await this.viewers.staff(agency.id, user);
    const status = statusAfterSaving(viewer.reviews);
    const id = await this.writes.create(agency.id, viewer, input, status, actor);
    if (!id) throw notFound();
    if (status === "with_client") await this.notifier.released(agency, id, "new");
    else await this.notifier.needsReview(agency, id, user);
    return this.visible(agency.id, viewer, id);
  }

  async update(
    agency: AgencyRow,
    user: UserRow,
    id: string,
    input: UpdateForm,
    actor: Actor,
  ): Promise<FormDetail> {
    const viewer = await this.viewers.staff(agency.id, user);
    const form = await this.visible(agency.id, viewer, id);
    refuseUnless(form, "edit");
    const status = statusAfterSaving(viewer.reviews);
    const orphanedKeys = await this.writes.update(agency.id, viewer, id, input, status, actor);
    if (!orphanedKeys) throw notFound();
    await this.storage.removeQuietly(orphanedKeys);
    if (status === "with_client") {
      await this.notifier.released(agency, id, form.released ? "updated" : "new");
    } else {
      await this.notifier.needsReview(agency, id, user);
    }
    return this.visible(agency.id, viewer, id);
  }

  async withdraw(
    agencyId: string,
    user: UserRow,
    id: string,
    version: number,
    actor: Actor,
  ): Promise<void> {
    const viewer = await this.viewers.staff(agencyId, user);
    refuseUnless(await this.visible(agencyId, viewer, id), "withdraw");
    const files = await this.writes.withdraw(agencyId, id, version, actor);
    await afterCommit(() => this.storage.removeQuietly(files));
  }

  /** In any status. Someone who could delete the version they saw is told when it has changed. */
  async delete(
    agencyId: string,
    user: UserRow,
    id: string,
    version: number,
    actor: Actor,
  ): Promise<void> {
    const viewer = await this.viewers.staff(agencyId, user);
    const form = await this.visible(agencyId, viewer, id);
    if (form.version !== version) throw formChanged();
    if (!form.can.delete) throw notAllowed();
    const files = await this.deletion.delete(agencyId, id, version, actor);
    await afterCommit(() => this.storage.removeQuietly(files));
    await this.notifier.deleted(agencyId, id);
  }

  /** The form, if the viewer may open it. Otherwise the same 404 as a missing one. */
  async visible(agencyId: string, viewer: StaffFormsViewer, id: string): Promise<FormDetail> {
    const form = isUuid(id) ? await this.forms.find(agencyId, viewer, id) : null;
    if (!form) throw notFound();
    return form;
  }
}

/** Answered or withdrawn since the page was read is a conflict; never having the right is a refusal. */
function refuseUnless(form: FormDetail, action: "edit" | "withdraw"): void {
  if (form.can[action]) return;
  if (form.status === "completed" || form.status === "withdrawn") throw formChanged();
  throw notAllowed();
}

const notAllowed = () => new ForbiddenException("You can't do that with this form");
