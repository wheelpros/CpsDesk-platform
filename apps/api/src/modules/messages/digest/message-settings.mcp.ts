import { Injectable } from "@nestjs/common";
import { messageSettingsInput, messageSettingsOutput } from "@cpsdesk/contracts";
import { StaffAccessService } from "../../connected-apps/access/staff-access.service";
import { readTool } from "../../mcp/registry/read-tool";
import { MessageSettingsService } from "./message-settings.service";

@Injectable()
export class MessageSettingsReads {
  constructor(
    private readonly access: StaffAccessService,
    private readonly settings: MessageSettingsService,
  ) {}

  tools() {
    return [
      readTool(
        "get_message_settings",
        "Read whether you are emailed about messages you haven't read.",
        messageSettingsInput,
        messageSettingsOutput,
        async (p) => {
          const user = await this.access.person(p, "chat_management:write");
          return this.settings.get(p.agencyId, user);
        },
      ),
    ];
  }
}
