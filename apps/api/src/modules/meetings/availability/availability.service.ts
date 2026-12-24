import { Injectable } from "@nestjs/common";
import type { Availability, OpenTimes, OpenTimesQuery, SaveAvailability } from "@cpsdesk/contracts";
import type { Actor, AgencyRow, WeeklyHours } from "@cpsdesk/db";
import { isUuid } from "../../../core/http/not-found";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { MeetingViewerService } from "../view/meeting-viewer";
import { AvailabilityRepository } from "./availability.repository";
import { OpenTimesService } from "./open-times.service";

const NINE_TO_FIVE: [string, string][] = [["09:00", "17:00"]];

type HoursAgency = Pick<AgencyRow, "id" | "timeZone" | "defaultLocale">;

/** What someone who hasn't saved their hours starts from: their agency's working week. */
function startingHours(agency: HoursAgency): Omit<Availability, "saved"> {
  const gulf = agency.defaultLocale === "ar";
  const workday = (open: boolean) => (open ? NINE_TO_FIVE : []);
  const weekly: WeeklyHours = {
    mon: workday(true),
    tue: workday(true),
    wed: workday(true),
    thu: workday(true),
    fri: workday(!gulf),
    sat: workday(false),
    sun: workday(gulf),
  };
  return {
    timeZone: agency.timeZone,
    slotMinutes: 30,
    bufferMinutes: 0,
    noticeHours: 24,
    horizonDays: 30,
    weekly,
    timeOff: [],
  };
}

/** A staff member's own bookable hours, and the open times they give. */
@Injectable()
export class AvailabilityService {
  constructor(
    private readonly viewers: MeetingViewerService,
    private readonly availability: AvailabilityRepository,
    private readonly openTimes: OpenTimesService,
  ) {}

  async mine(agency: HoursAgency, user: UserRow): Promise<Availability> {
    const viewer = await this.viewers.booker(agency.id, user);
    const found = await this.availability.of(agency.id, viewer.id);
    if (!found) return { ...startingHours(agency), saved: false };
    const { hours, timeOff } = found;
    return {
      timeZone: hours.timeZone,
      slotMinutes: hours.slotMinutes as Availability["slotMinutes"],
      bufferMinutes: hours.bufferMinutes,
      noticeHours: hours.noticeHours,
      horizonDays: hours.horizonDays,
      weekly: hours.weekly,
      timeOff: timeOff.map(({ dateFrom, dateTo, label }) => ({ dateFrom, dateTo, label })),
      saved: true,
    };
  }

  async save(agency: AgencyRow, user: UserRow, input: SaveAvailability, actor: Actor) {
    const viewer = await this.viewers.booker(agency.id, user);
    await this.availability.save(agency.id, viewer.id, input, actor);
    return this.mine(agency, user);
  }

  /** The zone a staff member works in: their saved one, or the agency's. */
  async zoneOf(agency: Pick<AgencyRow, "id" | "timeZone">, userId: string): Promise<string> {
    return (await this.availability.of(agency.id, userId))?.hours.timeZone ?? agency.timeZone;
  }

  async openTimesOf(agency: AgencyRow, user: UserRow, query: OpenTimesQuery): Promise<OpenTimes> {
    const viewer = await this.viewers.booker(agency.id, user);
    return this.openTimesFor(agency, viewer.id, query);
  }

  async openTimesFor(
    agency: Pick<AgencyRow, "id" | "timeZone">,
    userId: string,
    query: OpenTimesQuery,
  ) {
    const zone = query.zone ?? (await this.zoneOf(agency, userId));
    if (query.host !== undefined && !isUuid(query.host)) return { timeZone: zone, slots: [] };
    return this.openTimes.of(agency.id, [query.host ?? userId], query, zone);
  }
}
