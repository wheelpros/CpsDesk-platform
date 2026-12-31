import { sharedSampleTexts } from "@cpsdesk/db";
import type { ShowcaseContext } from "../../showcase-context";
import { ContractDesk } from "./contract-desk";
import { monthlyTerms, projectTerms } from "./terms";

/**
 * A contract at each point of its life, for a different client each time, and
 * the template the monthly ones start from.
 */
export async function seedContracts(ctx: ShowcaseContext): Promise<void> {
  const desk = new ContractDesk(ctx);
  const { clients } = ctx.sample.texts;
  const { waiting, ending, changes, draft, paper } = ctx.sample.contracts;

  const second = clients.second.name.ar;
  const signed = await desk.write(
    { client: second, title: ending.title, type: "project", days: [-160, 20] },
    projectTerms(ending),
  );
  await desk.signAs(second, await desk.send(signed));

  const third = clients.third.name.ar;
  const returned = await desk.write(
    { client: third, title: changes.title, type: "project", days: [14, 200] },
    projectTerms(changes),
  );
  await desk.askForChanges(third, await desk.send(returned));

  await desk.write(
    { client: clients.fourth.name.ar, title: draft.title, type: "support", days: [30, 395] },
    monthlyTerms(draft.purpose.ar),
  );
  await desk.uploadPaper({
    client: clients.fifth.name.ar,
    title: paper.title,
    type: "project",
    days: [-300, 240],
  });

  const toSign = await desk.write(
    { client: clients.first.name.ar, title: waiting.title, type: "project", days: [7, 190] },
    projectTerms(waiting),
  );
  await desk.send(toSign);
  await seedTemplate(ctx);
}

async function seedTemplate(ctx: ShowcaseContext) {
  const director = await ctx.director();
  await director.write("POST", "/api/contracts/templates", {
    name: sharedSampleTexts.contracts.templateName.ar,
    type: "service",
    language: "ar",
    text: monthlyTerms(),
  });
}
