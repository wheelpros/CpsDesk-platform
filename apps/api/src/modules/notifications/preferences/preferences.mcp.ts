import { Injectable } from "@nestjs/common";
import {
  notificationPreferencesReadInput,
  notificationPreferencesReadOutput,
} from "@cpsdesk/contracts";
import { StaffAccessService } from "../../connected-apps/access/staff-access.service";
import { readTool } from "../../mcp/registry/read-tool";
import { PreferencesService } from "./preferences.service";

@Injectable()
export class PreferenceReads {
  constructor(
    private readonly access: StaffAccessService,
    private readonly preferences: PreferencesService,
  ) {}

  tools() {
    return [
      readTool(
        "get_notification_preferences",
        "Read which notifications reach you by email and push, and whether they play a sound.",
        notificationPreferencesReadInput,
        notificationPreferencesReadOutput,
        async (p) =>
          this.preferences.get(p.agencyId, await this.access.person(p, "notifications:read")),
      ),
    ];
  }
}
