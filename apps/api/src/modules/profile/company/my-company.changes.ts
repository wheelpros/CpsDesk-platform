import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../../mcp/changes/change";
import { MyCompanyService } from "./my-company.service";

@Injectable()
export class MyCompanyChanges {
  constructor(private readonly companies: MyCompanyService) {}

  tools() {
    return [
      change(
        "update_my_company",
        "Change your company's name, contacts or description. Details left out stay as they are.",
        async ({ agency, user, actor }, input) => {
          requireChange(Object.keys(input).length);
          const { name, legalName, phone, whatsapp, website, description } =
            await this.companies.get(agency.id, user);
          const current = { name, legalName, phone, whatsapp, website, description };
          return {
            state: current,
            about: { ...current },
            apply: async () => {
              await this.companies.update(agency.id, user, { ...current, ...input }, actor);
              return user.clientAccountId ?? undefined;
            },
          };
        },
      ),
    ];
  }
}
