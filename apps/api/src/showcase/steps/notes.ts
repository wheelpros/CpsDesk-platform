import { showcaseCopy } from "@cpsdesk/db";
import type { ShowcaseContext } from "../showcase-context";

const { companies, notes } = showcaseCopy;

/** The Director's private notes on two clients, and the agency's announcements. */
export async function seedNotesAndAnnouncements(ctx: ShowcaseContext): Promise<void> {
  const director = await ctx.director();
  await director.write("PUT", `/api/clients/${await ctx.clientId(companies.oasis.ar)}/note`, {
    body: notes.oasisNote.ar,
  });
  await director.write("PUT", `/api/clients/${await ctx.clientId(companies.cedar.ar)}/note`, {
    body: notes.cedarNote.ar,
  });

  await director.write("POST", "/api/announcements", {
    audience: "clients",
    everyone: true,
    title: notes.portalTitle.ar,
    body: notes.portalBody.ar,
    email: false,
  });
  await director.write("POST", "/api/announcements", {
    audience: "team",
    everyone: true,
    title: notes.holidayTitle.ar,
    body: notes.holidayBody.ar,
    eventDate: daysFromToday(10),
    email: false,
  });
}

export function daysFromToday(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
