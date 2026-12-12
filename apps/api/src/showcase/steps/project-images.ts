import { showcaseProjects } from "@cpsdesk/db";
import { coverSvg } from "../images/artwork";
import { jpeg } from "../images/render";
import type { ShowcaseContext } from "../showcase-context";

/** A picture on every project and a cover on every published phase. */
export async function seedProjectImages(ctx: ShowcaseContext): Promise<void> {
  const director = await ctx.director();
  for (const project of showcaseProjects) {
    const projectId = await ctx.projectId(project.title);
    const image = await jpeg(coverSvg(project.title, 1200, 675), "project.jpg");
    await director.upload("PUT", `/api/projects/${projectId}/image`, image);
    for (const phase of project.phases.filter((p) => p.publish)) {
      const phaseId = await ctx.phaseId(project.title, phase.title);
      const cover = await jpeg(coverSvg(phase.title, 1200, 675), "cover.jpg");
      await director.upload("PUT", `/api/projects/${projectId}/phases/${phaseId}/cover`, cover);
    }
  }
}
