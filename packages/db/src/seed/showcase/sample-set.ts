import type { DemoMeetings } from "../data/demo-meetings";
import type { DirectorPhase } from "../data/demo-dashboard";
import type { AgencySample } from "../fill/fill-agency";
import { castOf } from "./build/cast";
import { contractsOf, type SampleContracts } from "./build/contracts";
import { meetingsOf } from "./build/meetings";
import { projectsOf } from "./build/projects";
import type { SampleTexts } from "./sample-texts";
import { workNotes } from "./shared/office-texts";

/** One type of company's demo: what the database seed writes, and the texts for the rest. */
export interface SampleSet extends AgencySample {
  meetings: DemoMeetings;
  directorPhase: DirectorPhase;
  contracts: SampleContracts;
  texts: SampleTexts;
}

export const sampleSetOf = (texts: SampleTexts): SampleSet => ({
  mailDomain: "demo",
  cast: castOf(texts),
  projects: projectsOf(texts),
  meetings: meetingsOf(texts),
  directorPhase: {
    title: texts.projects.launch.phases[1].title.ar,
    note: workNotes.approval.ar,
  },
  contracts: contractsOf(texts),
  texts,
});
