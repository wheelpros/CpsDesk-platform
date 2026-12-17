import { Injectable } from "@nestjs/common";
import { noInput, settingsOutput, permissionInput, permissionOutput } from "@cpsdesk/contracts";
import { pageOfItems } from "../../core/http/paging";
import { readTool } from "../mcp/registry/read-tool";
import { CompanyService } from "./company/company.service";
import { PermissionsSettingsService } from "./permissions/permissions-settings.service";

@Injectable()
export class SettingsReads {
  constructor(
    private readonly company: CompanyService,
    private readonly permissions: PermissionsSettingsService,
  ) {}
  tools() {
    return [
      readTool(
        "get_settings",
        "Read company names, website, default language and time zone.",
        noInput,
        settingsOutput,
        async (p) => ({ ...(await this.company.read(p.agencyId)), timeZone: p.timeZone }),
      ),
      readTool(
        "get_permissions",
        "Read permissions by role, or effective permissions for a staff ID.",
        permissionInput,
        permissionOutput,
        async (p, { personId, page }) => {
          if (personId !== undefined)
            return pageOfItems((await this.permissions.person(p.agencyId, personId)).rows, page);
          return pageOfItems((await this.permissions.roles(p.agencyId)).rows, page);
        },
      ),
    ];
  }
}
