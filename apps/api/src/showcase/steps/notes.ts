import { sharedSampleTexts } from "@cpsdesk/db";
import type { ShowcaseContext } from "../showcase-context";

const { announcements } = sharedSampleTexts;

/** The Director's private notes on two clients, and the agency's announcements. */
export async function seedNotesAndAnnouncements(ctx: ShowcaseContext): Promise<void> {
  const director = await ctx.director();
  const { clients, notes } = ctx.sample.texts;
  await director.write("PUT", `/api/clients/${await ctx.clientId(clients.first.name.ar)}/note`, {
    body: notes.first.ar,
  });
  await director.write("PUT", `/api/clients/${await ctx.clientId(clients.third.name.ar)}/note`, {
    body: notes.third.ar,
  });

  await director.write("POST", "/api/announcements", {
    audience: "clients",
    everyone: true,
    title: announcements.portalTitle.ar,
    body: announcements.portalBody.ar,
    email: false,
  });
  await director.write("POST", "/api/announcements", {
    audience: "team",
    everyone: true,
    title: announcements.holidayTitle.ar,
    body: announcements.holidayBody.ar,
    eventDate: daysFromToday(10),
    email: false,
  });
}

export function daysFromToday(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
