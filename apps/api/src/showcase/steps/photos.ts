import { avatarSvg } from "../images/artwork";
import { jpeg } from "../images/render";
import type { ShowcaseContext } from "../showcase-context";

/** Everyone who can sign in: the staff, then each client company's people. */
function everyoneEmails(ctx: ShowcaseContext): string[] {
  const { people, clients: companies } = ctx.sample.cast;
  const staff = people.map((person) => ctx.staffEmail(person.role));
  const clients = companies.flatMap((client) =>
    [client.owner, ...client.teammates].map((person) => person.email),
  );
  return [...staff, ...clients];
}

/** A profile photo for every person, so lists and chats show faces rather than initials. */
export async function seedPhotos(ctx: ShowcaseContext): Promise<void> {
  for (const email of everyoneEmails(ctx)) {
    const visitor = await ctx.as(email);
    await visitor.upload("PUT", "/api/me/photo", await jpeg(avatarSvg(email), "photo.jpg"), {
      field: "photo",
    });
  }
}
