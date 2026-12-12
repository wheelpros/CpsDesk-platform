import { showcaseCopy } from "@cpsdesk/db";
import { coverSvg, markSheetSvg, swatchesSvg } from "../images/artwork";
import { pdf, png } from "../images/render";
import type { UploadFile } from "../multipart";
import type { Visitor } from "../showcase-api";
import type { ShowcaseContext } from "../showcase-context";

const { companies, library: l } = showcaseCopy;

const EVERYONE = { access: "everyone", userIds: [] };

/**
 * Brand files and a monthly report, shared with Lumen. Files go up under a
 * plain name and are then renamed, as the library keeps the name it's given.
 */
export async function seedLibrary(ctx: ShowcaseContext): Promise<void> {
  const director = await ctx.director();
  const brand = await director.write<{ id: string }>("POST", "/api/library/folders", {
    name: l.brandFolder.ar,
  });
  const reports = await director.write<{ id: string }>("POST", "/api/library/folders", {
    name: l.reportsFolder.ar,
  });

  const files = [
    await add(
      director,
      brand.id,
      await png(markSheetSvg("lumen-logo"), "logo.png"),
      l.logoSheet.ar,
    ),
    await add(
      director,
      brand.id,
      await png(swatchesSvg("lumen-colours"), "palette.png"),
      l.palette.ar,
    ),
    await add(
      director,
      brand.id,
      await png(coverSvg("moodboard", 1200, 800), "mood.png"),
      l.moodboard.ar,
    ),
    await add(director, reports.id, pdf("report.pdf"), l.report.ar),
  ];
  await director.write("POST", "/api/library/shares", {
    fileIds: files,
    clientIds: [await ctx.clientId(companies.lumen.ar)],
  });
}

async function add(director: Visitor, folderId: string, file: UploadFile, name: string) {
  const saved = await director.upload<{ id: string }>("POST", "/api/library/files", file, {
    fields: { options: JSON.stringify({ folderId, team: EVERYONE }) },
  });
  await director.write("PATCH", `/api/library/files/${saved.id}`, { name });
  return saved.id;
}
