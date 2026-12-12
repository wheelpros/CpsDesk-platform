import type { DemoText } from "../../demo-text-type";
import { meetingTexts } from "./meetings";
import { peopleTexts } from "./people";
import { projectTexts } from "./projects";

/**
 * Every sample value the demo agencies seed, in each portal language. A demo
 * site stores one of them and shows the visitor the one in their language,
 * so a page never mixes them. Covered by a test: a seeded value missing here
 * fails it.
 */
export const demoTranslations: readonly DemoText[] = [
  ...peopleTexts,
  ...projectTexts,
  ...meetingTexts,
];
