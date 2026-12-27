import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../../mcp/changes/change";
import { AvailabilityService } from "./availability.service";

@Injectable()
export class AvailabilityChanges {
  constructor(private readonly availability: AvailabilityService) {}

  tools() {
    return [
      change(
        "set_my_availability",
        "Change when people can book you. weekly and timeOff replace the whole list, so read them first.",
        async ({ agency, user, actor }, input) => {
          requireChange(Object.keys(input).length);
          const { saved, ...current } = await this.availability.mine(agency, user);
          return {
            state: [saved, current],
            apply: async () => {
              await this.availability.save(agency, user, { ...current, ...input }, actor);
              return user.id;
            },
          };
        },
      ),
    ];
  }
}
