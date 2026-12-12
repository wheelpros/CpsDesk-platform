import { BadRequestException } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import { todayIn } from "../../../../core/time/today-in";

export function checkDueDate(agency: AgencyRow, dueDate: string): void {
  if (dueDate < todayIn(agency.timeZone, new Date())) {
    throw new BadRequestException("Choose today or a later day");
  }
}
