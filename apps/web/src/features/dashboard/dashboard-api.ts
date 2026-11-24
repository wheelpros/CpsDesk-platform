import {
  clientCalendarSchema,
  myWorkSchema,
  teamWorkSchema,
  type ClientCalendar,
  type MyWork,
  type TeamWork,
} from "@cpsdesk/contracts";
import { request } from "@/shared/lib/api";

export const dashboardApi = {
  myWork: (): Promise<MyWork> => request(myWorkSchema, "/dashboard/my-work"),
  teamWork: (person: string | null): Promise<TeamWork> =>
    request(
      teamWorkSchema,
      `/dashboard/team-work${person ? `?${new URLSearchParams({ person })}` : ""}`,
    ),
  calendar: (from: string, to: string): Promise<ClientCalendar> =>
    request(clientCalendarSchema, `/dashboard/calendar?${new URLSearchParams({ from, to })}`),
};
