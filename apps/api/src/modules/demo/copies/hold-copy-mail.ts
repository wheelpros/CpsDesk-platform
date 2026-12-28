import { Inject, Injectable, type OnModuleInit } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../../config";
import { MailService } from "../../../core/mail/mail.service";
import { DemoCopiesRepository } from "./copies.repository";

/** A visitor's copy writes to nobody: they can type any address into it. */
@Injectable()
export class HoldCopyMail implements OnModuleInit {
  constructor(
    private readonly mail: MailService,
    private readonly copies: DemoCopiesRepository,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  onModuleInit(): void {
    if (!this.config.DEMO_LINKS) return;
    this.mail.holdFor(async (agencyId) => (await this.copies.find(agencyId)) !== null);
  }
}
