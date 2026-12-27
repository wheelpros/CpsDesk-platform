import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../../mcp/changes/change";
import { BrandingService } from "../branding/branding.service";
import { TimeZoneService } from "../time-zone/time-zone.service";
import { CompanyService } from "./company.service";

@Injectable()
export class CompanyChanges {
  constructor(
    private readonly company: CompanyService,
    private readonly zones: TimeZoneService,
    private readonly branding: BrandingService,
  ) {}

  tools() {
    return [this.details(), this.timeZone(), this.color(), this.removeLogo()];
  }

  private details() {
    return change(
      "update_company_details",
      "Change the portal's name, contacts and default language. Details left out stay as they are.",
      async ({ agency, actor }, input) => {
        requireChange(Object.keys(input).length);
        const current = await this.company.read(agency.id);
        return {
          state: current,
          about: { ...current },
          apply: async () => {
            await this.company.update(agency.id, { ...current, ...input }, actor);
            return agency.id;
          },
        };
      },
    );
  }

  private timeZone() {
    return change(
      "set_time_zone",
      "Set the agency's time zone, which decides when a day starts for due dates and reminders.",
      async ({ agency, actor }, { timeZone }) => {
        const current = await this.zones.current(agency.id);
        requireChange(current.timeZone !== timeZone);
        await this.zones.assertKnown(agency.id, timeZone);
        return {
          state: current,
          about: { currentTimeZone: current.timeZone },
          apply: async () => {
            await this.zones.choose(agency.id, timeZone, actor);
            return agency.id;
          },
        };
      },
    );
  }

  private color() {
    return change(
      "set_brand_color",
      "Set the portal's brand colour, or null for the default theme.",
      async ({ agency, actor }, { color }) => {
        requireChange(agency.brandColor !== color);
        return {
          state: agency.brandColor,
          about: { currentColor: agency.brandColor ?? "default" },
          apply: async () => {
            await this.branding.setColor(agency, color, actor);
            return agency.id;
          },
        };
      },
    );
  }

  private removeLogo() {
    return change(
      "remove_logo",
      "Remove the agency logo for this theme. The dark theme then uses the light logo.",
      async ({ agency, actor }, { variant }) => {
        const { logoUrl, logoDarkUrl } = await this.branding.read(agency);
        const logo = variant === "light" ? logoUrl : logoDarkUrl;
        requireChange(logo);
        return {
          state: logo,
          apply: async () => {
            await this.branding.removeLogo(agency, variant, actor);
            return agency.id;
          },
        };
      },
    );
  }
}
