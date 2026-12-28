import { sampleSets } from "../showcase";

/** A phase the Director signs off, found by its title. */
export interface DirectorPhase {
  title: string;
  note: string;
}

/** A demo phase each agency's Director works on (by its title), so their My tasks isn't empty. */
export const directorPhases: Record<string, DirectorPhase> = {
  acme: { title: "Build and content entry", note: "Signs off the templates" },
  beta: { title: "تصميم الصفحة الرئيسية", note: "اعتماد التصميم" },
  demo: sampleSets.marketing_agency.directorPhase,
};
