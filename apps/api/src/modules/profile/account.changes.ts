import { Injectable } from "@nestjs/common";
import { change } from "../mcp/changes/change";
import { MyProfileService } from "./my-profile.service";
import { CompanyService } from "../settings/company/company.service";
@Injectable()
export class AccountChanges {
  constructor(
    private readonly profiles: MyProfileService,
    private readonly company: CompanyService,
  ) {}
  tools() {
    return [
      change(
        "update_my_profile",
        "Replace your own name, phone and WhatsApp number.",
        async ({ agency, user, actor }, input) => ({
          state: await this.profiles.get(agency.id, user),
          apply: async () => {
            await this.profiles.update(agency.id, user, input, actor);
            return user.id;
          },
        }),
      ),
      change(
        "update_website_address",
        "Replace or clear the agency website address.",
        async ({ agency, actor }, input) => {
          const current = await this.company.read(agency.id);
          return {
            state: current,
            apply: async () => {
              await this.company.update(
                agency.id,
                { ...current, websiteUrl: input.websiteUrl },
                actor,
              );
              return agency.id;
            },
          };
        },
      ),
    ];
  }
}
