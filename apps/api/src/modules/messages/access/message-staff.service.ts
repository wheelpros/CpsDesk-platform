import { Injectable } from "@nestjs/common";
import { PermissionService } from "../../../core/permissions/permission.service";
import type { ChatPerson } from "./chat-rules";
import type { ChatRecord } from "../chats/chats.repository";

@Injectable()
export class MessageStaffService {
  constructor(private readonly permissions: PermissionService) {}

  available(agencyId: string, people: ChatPerson[]) {
    return this.permissions.holders(
      agencyId,
      people.filter((p) => p.active).map((person) => ({ ...person, kind: "staff" as const })),
      "pages.messages",
    );
  }

  /** A permission change leaves client history readable, with no sends or presence. */
  async checkAnswerers(agencyId: string, records: ChatRecord[]) {
    const clients = records.filter((record) => record.chat.kind === "client");
    if (!clients.length) return;
    const allowed = new Set(
      (
        await this.available(
          agencyId,
          clients.map((r) => r.parties.staff),
        )
      ).map((p) => p.id),
    );
    for (const { parties } of clients) {
      if (!allowed.has(parties.staff.id)) parties.staff.active = false;
    }
  }
}
