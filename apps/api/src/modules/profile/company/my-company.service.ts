import { createHash } from "node:crypto";
import { ForbiddenException, Injectable } from "@nestjs/common";
import type { MyCompany, UpdateMyCompany } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { companyLogoUrlOf } from "../../photos/company-logo-url";
import { toCompanyLogo } from "./company-logo";
import { MyCompanyRepository, type MyCompanyRecord } from "./my-company.repository";

/** The company behind a client account. Only its owner reads or changes it here. */
@Injectable()
export class MyCompanyService {
  constructor(private readonly companies: MyCompanyRepository) {}

  async get(agencyId: string, user: UserRow): Promise<MyCompany> {
    return toContract(await this.owned(agencyId, user));
  }

  async update(
    agencyId: string,
    user: UserRow,
    input: UpdateMyCompany,
    actor: Actor,
  ): Promise<MyCompany> {
    const { account } = await this.owned(agencyId, user);
    await this.companies.update(agencyId, account.id, input, actor);
    return this.get(agencyId, user);
  }

  async uploadLogo(
    agencyId: string,
    user: UserRow,
    upload: Buffer,
    actor: Actor,
  ): Promise<MyCompany> {
    const { account } = await this.owned(agencyId, user);
    const logo = await toCompanyLogo(upload);
    const sha256 = createHash("sha256").update(logo.content).digest("hex");
    await this.companies.saveLogo(agencyId, account.id, { ...logo, sha256 }, actor);
    return this.get(agencyId, user);
  }

  async removeLogo(agencyId: string, user: UserRow, actor: Actor): Promise<MyCompany> {
    const { account } = await this.owned(agencyId, user);
    await this.companies.removeLogo(agencyId, account.id, actor);
    return this.get(agencyId, user);
  }

  private async owned(agencyId: string, user: UserRow): Promise<MyCompanyRecord> {
    const record = await this.companies.findOwnedBy(agencyId, user.id);
    if (!record) throw new ForbiddenException("Only the account owner can open the company");
    return record;
  }
}

function toContract({ account, logoSha256 }: MyCompanyRecord): MyCompany {
  return {
    name: account.name,
    legalName: account.legalName,
    phone: account.phone,
    whatsapp: account.whatsapp,
    website: account.website,
    description: account.description,
    logoUrl: companyLogoUrlOf(account.id, logoSha256),
  };
}
