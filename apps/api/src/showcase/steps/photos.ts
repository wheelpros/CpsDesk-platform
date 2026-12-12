import { showcaseAgency } from "@cpsdesk/db";
import { avatarSvg } from "../images/artwork";
import { jpeg } from "../images/render";
import { staffEmail, type ShowcaseContext } from "../showcase-context";

/** Everyone who can sign in: the staff, then each client company's people. */
function everyoneEmails(): string[] {
  const staff = showcaseAgency.people.map((person) => staffEmail(person.role));
  const clients = showcaseAgency.clients.flatMap((client) =>
    [client.owner, ...client.teammates].map((person) => person.email),
  );
  return [...staff, ...clients];
}

/** A profile photo for every person, so lists and chats show faces rather than initials. */
export async function seedPhotos(ctx: ShowcaseContext): Promise<void> {
  for (const email of everyoneEmails()) {
    const visitor = await ctx.as(email);
    await visitor.upload("PUT", "/api/me/photo", await jpeg(avatarSvg(email), "photo.jpg"), {
      field: "photo",
    });
  }
}
