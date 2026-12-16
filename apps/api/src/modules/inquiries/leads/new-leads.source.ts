import { ForbiddenException, Injectable } from "@nestjs/common";
import type { ShellCountSource, ShellViewer } from "../../shell/shell-counts";
import { inquiryViewerOf } from "../inquiry-viewer";
import { LeadsRepository } from "./leads.repository";

/** The Inquiries badge: new leads the viewer can work, so the same leads their lead sheets let them act on. */
@Injectable()
export class NewLeadsSource implements ShellCountSource {
  readonly key = "inquiries";

  constructor(private readonly leads: LeadsRepository) {}

  async count({ agencyId, user, holds }: ShellViewer): Promise<number | undefined> {
    try {
      const viewer = inquiryViewerOf(user, holds);
      return this.leads.countNew(agencyId, viewer.id, viewer.manages ? null : viewer.id);
    } catch (error) {
      if (error instanceof ForbiddenException) return undefined;
      throw error;
    }
  }
}
