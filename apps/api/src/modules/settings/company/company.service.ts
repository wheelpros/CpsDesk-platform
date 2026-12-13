import { Injectable } from "@nestjs/common";
import type { CompanyDetails, UpdateCompanyDetails } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import { CompanyRepository } from "./company.repository";

/** The company's name, contacts and default language, as the Director keeps them. */
@Injectable()
export class CompanyService {
  constructor(private readonly company: CompanyRepository) {}

  read(agencyId: string): Promise<CompanyDetails> {
    return this.company.read(agencyId);
  }

  update(agencyId: string, input: UpdateCompanyDetails, actor: Actor): Promise<CompanyDetails> {
    return this.company.update(agencyId, input, actor);
  }
}
