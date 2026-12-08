import { Injectable } from "@nestjs/common";
import type { OpenTimes } from "@cpsdesk/contracts";
import { todayIn } from "../../../core/time/today-in";
import { MeetingsRepository } from "../meetings.repository";
import { addDays, daysOf, openTimes } from "../rules/time";
import { AvailabilityRepository } from "./availability.repository";

/** At most this many days are worked out per call: a month view and a little. */
const MAX_DAYS = 42;

/**
 * Open times across one or more staff: a time is open when at least one of
 * them is free then. Days are read in each person's own zone, with a day of
 * margin each side so a viewer in another zone still gets their whole range.
 */
@Injectable()
export class OpenTimesService {
  constructor(
    private readonly availability: AvailabilityRepository,
    private readonly meetings: MeetingsRepository,
  ) {}

  async of(
    agencyId: string,
    hostIds: string[],
    query: { from: string; to: string; duration: number },
    viewerZone: string,
  ): Promise<OpenTimes> {
    const days = daysOf(query.from, query.to);
    if (days.length === 0 || days.length > MAX_DAYS) return { timeZone: viewerZone, slots: [] };
    const people = await this.availability.ofMany(agencyId, hostIds);
    const fromDate = addDays(query.from, -1);
    const toDate = addDays(query.to, 1);
    const busy = await this.meetings.busy(
      agencyId,
      people.map((p) => p.hours.userId),
      new Date(`${fromDate}T00:00:00Z`),
      new Date(`${addDays(toDate, 1)}T00:00:00Z`),
    );
    const now = new Date();
    const open = new Set<number>();
    for (const { hours, timeOff } of people) {
      const slots = openTimes({
        hours,
        timeOff,
        busy: busy.filter((b) => b.hostUserId === hours.userId),
        fromDate,
        toDate,
        durationMinutes: query.duration,
        now,
      });
      for (const slot of slots) open.add(slot.getTime());
    }
    const inRange = [...open]
      .sort((a, b) => a - b)
      .filter((at) => {
        const day = todayIn(viewerZone, new Date(at));
        return day >= query.from && day <= query.to;
      });
    return {
      timeZone: viewerZone,
      slots: inRange.map((at) => ({ startsAt: new Date(at).toISOString() })),
    };
  }

  /** Whether a time is one of these staff's open times, and whose. */
  async hostsFreeAt(
    agencyId: string,
    hostIds: string[],
    startsAt: Date,
    durationMinutes: number,
  ): Promise<string[]> {
    const people = await this.availability.ofMany(agencyId, hostIds);
    const day = startsAt.toISOString().slice(0, 10);
    const fromDate = addDays(day, -1);
    const toDate = addDays(day, 1);
    const busy = await this.meetings.busy(
      agencyId,
      people.map((p) => p.hours.userId),
      new Date(`${fromDate}T00:00:00Z`),
      new Date(`${addDays(toDate, 1)}T00:00:00Z`),
    );
    const now = new Date();
    return people
      .filter(({ hours, timeOff }) =>
        openTimes({
          hours,
          timeOff,
          busy: busy.filter((b) => b.hostUserId === hours.userId),
          fromDate,
          toDate,
          durationMinutes,
          now,
        }).some((slot) => slot.getTime() === startsAt.getTime()),
      )
      .map(({ hours }) => hours.userId);
  }
}
