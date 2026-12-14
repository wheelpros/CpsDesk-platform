import { ForbiddenException, Injectable } from "@nestjs/common";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import type { ShellCountSource } from "../../shell/shell-counts";
import { InquiryViewerService } from "../inquiry-viewer";
import { LeadsRepository } from "./leads.repository";

/** The Inquiries badge: new leads the viewer can work, so the same leads their lead sheets let them act on. */
@Injectable()
export class NewLeadsSource implements ShellCountSource {
  readonly key = "inquiries";

  constructor(
    private readonly viewers: InquiryViewerService,
    private readonly leads: LeadsRepository,
  ) {}

  async count(agencyId: string, user: UserRow): Promise<number | undefined> {
    try {
      const viewer = await this.viewers.of(agencyId, user);
      return this.leads.countNew(agencyId, viewer.id, viewer.manages ? null : viewer.id);
    } catch (error) {
      if (error instanceof ForbiddenException) return undefined;
      throw error;
    }
  }
}
