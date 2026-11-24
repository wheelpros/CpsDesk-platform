import { Injectable } from "@nestjs/common";
import type { Availability, OpenTimes, OpenTimesQuery, SaveAvailability } from "@cpsdesk/contracts";
import type { Actor, AgencyRow, WeeklyHours } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions.repository";
import { MeetingViewerService } from "../meeting-viewer";
import { AvailabilityRepository } from "./availability.repository";
import { OpenTimesService } from "./open-times.service";
import { defaultZoneOf } from "../time";

const NINE_TO_FIVE: [string, string][] = [["09:00", "17:00"]];

/** What someone who hasn't saved their hours starts from: their agency's working week. */
function startingHours(agency: AgencyRow): Omit<Availability, "saved"> {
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
    timeZone: defaultZoneOf(agency),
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

  async mine(agency: AgencyRow, user: UserRow): Promise<Availability> {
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

  /** The viewer's own open times, or a teammate's when booking for them. */
  /** The zone a staff member works in: their saved one, or the agency's. */
  async zoneOf(agency: AgencyRow, userId: string): Promise<string> {
    return (await this.availability.of(agency.id, userId))?.hours.timeZone ?? defaultZoneOf(agency);
  }

  async openTimesOf(agency: AgencyRow, user: UserRow, query: OpenTimesQuery): Promise<OpenTimes> {
    const viewer = await this.viewers.booker(agency.id, user);
    const zone = query.zone ?? (await this.zoneOf(agency, viewer.id));
    return this.openTimes.of(agency.id, [query.host ?? viewer.id], query, zone);
  }
}
