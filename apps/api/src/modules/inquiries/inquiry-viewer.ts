import { ForbiddenException, Injectable } from "@nestjs/common";
import type { Permission } from "@cpsdesk/permissions";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { PermissionService } from "../../core/permissions/permission.service";

/**
 * A staff member with the Inquiries page. manages (inquiries.write) creates,
 * edits, closes and deletes inquiries and works every lead; anyone else works
 * only the leads of the inquiries they own. makesClients (clients.approve)
 * may turn a lead into a client.
 */
export interface InquiryViewer {
  id: string;
  name: string;
  manages: boolean;
  makesClients: boolean;
}

@Injectable()
export class InquiryViewerService {
  constructor(private readonly permissions: PermissionService) {}

  async of(agencyId: string, user: UserRow): Promise<InquiryViewer> {
    return inquiryViewerOf(user, new Set(await this.permissions.held(agencyId, user)));
  }
}

export function inquiryViewerOf(user: UserRow, holds: ReadonlySet<Permission>): InquiryViewer {
  if (!holds.has("inquiries.read"))
    throw new ForbiddenException("You don't have permission to do that");
  return {
    id: user.id,
    name: user.name,
    manages: holds.has("inquiries.write"),
    makesClients: holds.has("clients.approve"),
  };
}

export function requireManager(viewer: InquiryViewer): void {
  if (!viewer.manages) throw new ForbiddenException("You don't have permission to do that");
}
