import { Inject, Injectable } from "@nestjs/common";
import type { Agency, AgencyBrand, MovedAgency } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, googleConfig, webUrlOf, type AppConfig } from "../../config";
import { agencySubdomainFromHost } from "../../core/tenancy/host";
import { AgencyRepository, type LogoRow, type LogoVariant } from "./agency.repository";
import { logoUrl } from "./logo-url";

@Injectable()
export class AgencyService {
  constructor(
    private readonly agencies: AgencyRepository,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** What the signed-out pages and the shell brand themselves with. */
  async publicProfile(agency: AgencyRow): Promise<Agency> {
    const contact = await this.agencies.contact(agency.id);
    return {
      id: agency.id,
      subdomain: agency.subdomain,
      name: agency.name,
      nameAr: agency.nameAr,
      defaultLocale: agency.defaultLocale,
      timeZone: agency.timeZone,
      signInMethods: googleConfig(this.config) ? ["password", "google"] : ["password"],
      brand: await this.brand(agency),
      legalName: contact.legalName,
      websiteUrl: contact.websiteUrl,
      support: { email: contact.supportEmail, whatsapp: contact.supportWhatsapp },
      demo: this.config.DEMO_MODE,
    };
  }

  /** The present address for a host whose agency was renamed, or null for any other host. */
  async movedFrom(host: string | undefined): Promise<MovedAgency | null> {
    const former = agencySubdomainFromHost(host, this.config.BASE_DOMAIN);
    const current = former ? await this.agencies.movedTo(former) : null;
    return current ? { origin: webUrlOf(this.config, current, "") } : null;
  }

  async brand(agency: Pick<AgencyRow, "id" | "brandColor">): Promise<AgencyBrand> {
    const hashes = await this.agencies.logoHashes(agency.id);
    return {
      color: agency.brandColor,
      logoUrl: logoUrl("light", hashes.light),
      logoDarkUrl: logoUrl("dark", hashes.dark),
    };
  }

  /** The dark logo falls back to the light one, so a dark page never shows a broken image. */
  async logo(agencyId: string, variant: LogoVariant): Promise<LogoRow | null> {
    const logo = await this.agencies.findLogo(agencyId, variant);
    if (logo || variant === "light") return logo;
    return this.agencies.findLogo(agencyId, "light");
  }
}
