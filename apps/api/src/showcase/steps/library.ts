import type { SampleArt, SampleFile } from "@cpsdesk/db";
import { coverSvg, markSheetSvg, swatchesSvg } from "../images/artwork";
import { pdf, png } from "../images/render";
import type { UploadFile } from "../multipart";
import type { Visitor } from "../showcase-api";
import type { ShowcaseContext } from "../showcase-context";

/** Draws each kind of sample file; the seed keeps one company's files apart from another's. */
const DRAW: Record<SampleArt, (seed: string) => Promise<UploadFile>> = {
  marks: (seed) => png(markSheetSvg(seed), "marks.png"),
  swatches: (seed) => png(swatchesSvg(seed), "swatches.png"),
  cover: (seed) => png(coverSvg(seed, 1200, 800), "cover.png"),
  pdf: async () => pdf("document.pdf"),
};

const EVERYONE = { access: "everyone", userIds: [] };

/**
 * Working files and a report, shared with the second client. Files go up under
 * a plain name and are then renamed, as the library keeps the name it's given.
 */
export async function seedLibrary(ctx: ShowcaseContext): Promise<void> {
  const director = await ctx.director();
  const { clients, library } = ctx.sample.texts;
  const folder = (name: string) =>
    director.write<{ id: string }>("POST", "/api/library/folders", { name });
  const working = await folder(library.folder.ar);
  const reports = await folder(library.reportsFolder.ar);

  const seed = clients.second.mailbox;
  const fileIds: string[] = [];
  for (const file of library.files) fileIds.push(await add(director, working.id, file, seed));
  fileIds.push(await add(director, reports.id, library.report, seed));
  await director.write("POST", "/api/library/shares", {
    fileIds,
    clientIds: [await ctx.clientId(clients.second.name.ar)],
  });
}

async function add(director: Visitor, folderId: string, file: SampleFile, seed: string) {
  const drawn = await DRAW[file.art](`${seed}-${file.art}`);
  const saved = await director.upload<{ id: string }>("POST", "/api/library/files", drawn, {
    fields: { options: JSON.stringify({ folderId, team: EVERYONE }) },
  });
  await director.write("PATCH", `/api/library/files/${saved.id}`, { name: file.name.ar });
  return saved.id;
}
