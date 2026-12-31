import { LOCALES } from "../../../schema";
import type { DemoText } from "../../demo-text-type";
import type { SamplePhase, SampleTexts, TitledText } from "../sample-texts";

/** What one contract is for: a client's project, with a line for each phase of it. */
export interface SampleContract {
  title: DemoText;
  purpose: DemoText;
  included: DemoText;
}

export interface SampleContracts {
  /** The first client's, waiting for its signature. */
  waiting: SampleContract;
  /** The second client's, signed and close to its last day. */
  ending: SampleContract;
  /** The third client's, sent back with a question. */
  changes: SampleContract;
  /** The fourth client's, still being written. */
  draft: Omit<SampleContract, "included">;
  /** The fifth client's, signed on paper long before the portal. */
  paper: { title: DemoText };
}

export const contractsOf = ({ projects }: SampleTexts): SampleContracts => ({
  waiting: contractFor(projects.main),
  ending: contractFor(projects.inReview),
  changes: contractFor(projects.launch),
  draft: { title: projects.ongoing.title, purpose: projects.ongoing.about },
  paper: { title: projects.early.title },
});

const contractFor = (project: TitledText & { phases: SamplePhase[] }): SampleContract => ({
  title: project.title,
  purpose: project.about,
  included: linesOf(project.phases.map((phase) => phase.title)),
});

/** Several texts as one, a line each, so the whole of it still has every language. */
const linesOf = (texts: DemoText[]): DemoText =>
  Object.fromEntries(
    LOCALES.map((locale) => [locale, texts.map((text) => text[locale]).join("\n")]),
  ) as DemoText;
