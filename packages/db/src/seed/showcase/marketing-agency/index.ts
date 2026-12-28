import type { SampleTexts } from "../sample-texts";
import { clients, notes } from "./clients";
import { chats, meetings } from "./conversations";
import { firstProjects } from "./first-projects";
import { laterProjects } from "./later-projects";
import { library, posts } from "./published";
import { brief, inquiry } from "./questionnaires";
import { reports } from "./reports";

export const marketingAgency: SampleTexts = {
  clients,
  projects: { ...firstProjects, ...laterProjects },
  meetings,
  chats,
  posts,
  brief,
  inquiry,
  library,
  notes,
  reports,
};
