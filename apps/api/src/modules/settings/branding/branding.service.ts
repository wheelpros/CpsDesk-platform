import type { WebpImage } from "../../../core/storage/image/reencode-image";
import { Injectable } from "@nestjs/common";
import type { Branding, LogoVariant } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { AgencyService } from "../../agency/agency.service";
import { BrandingRepository } from "./branding.repository";
import { toLogoImage } from "./logo-image";

/** Every answer is the brand as the shell will show it, so the page and the shell agree. */
@Injectable()
export class BrandingService {
  constructor(
    private readonly branding: BrandingRepository,
    private readonly agency: AgencyService,
  ) {}

  read(agency: AgencyRow): Promise<Branding> {
    return this.agency.brand(agency);
  }

  async uploadLogo(agency: AgencyRow, variant: LogoVariant, upload: Buffer, actor: Actor) {
    return this.saveLogo(agency, variant, await toLogoImage(upload), actor);
  }

  async saveLogo(agency: AgencyRow, variant: LogoVariant, image: WebpImage, actor: Actor) {
    await this.branding.saveLogo(agency.id, variant, image, actor);
    return this.agency.brand(agency);
  }

  async removeLogo(agency: AgencyRow, variant: LogoVariant, actor: Actor): Promise<Branding> {
    await this.branding.removeLogo(agency.id, variant, actor);
    return this.agency.brand(agency);
  }

  async setColor(agency: AgencyRow, color: string | null, actor: Actor): Promise<Branding> {
    const brandColor = await this.branding.setColor(agency.id, color, actor);
    return this.agency.brand({ id: agency.id, brandColor });
  }
}
