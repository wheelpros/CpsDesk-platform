import { showcaseDirectorPhase } from "../showcase/meetings";

/** A demo phase each agency's Director works on (by its title), so their My tasks isn't empty. */
export const directorPhases: Record<string, { title: string; note: string }> = {
  acme: { title: "Build and content entry", note: "Signs off the templates" },
  beta: { title: "تصميم الصفحة الرئيسية", note: "اعتماد التصميم" },
  demo: showcaseDirectorPhase,
};
