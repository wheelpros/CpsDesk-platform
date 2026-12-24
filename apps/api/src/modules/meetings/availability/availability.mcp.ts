import { Injectable } from "@nestjs/common";
import { myAvailabilityInput, myAvailabilityOutput } from "@cpsdesk/contracts";
import { StaffAccessService } from "../../connected-apps/access/staff-access.service";
import { readTool } from "../../mcp/registry/read-tool";
import { AvailabilityService } from "./availability.service";

@Injectable()
export class AvailabilityReads {
  constructor(
    private readonly access: StaffAccessService,
    private readonly availability: AvailabilityService,
  ) {}

  tools() {
    return [
      readTool(
        "get_my_availability",
        "Read the weekly hours, notice and days off that decide when people can book you.",
        myAvailabilityInput,
        myAvailabilityOutput,
        async (p) => {
          const person = await this.access.person(p, "meetings:read");
          const { agencyId: id, timeZone, defaultLocale } = p;
          return this.availability.mine({ id, timeZone, defaultLocale }, person);
        },
      ),
    ];
  }
}
