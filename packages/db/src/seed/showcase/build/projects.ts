import type { DemoPhase, DemoProject } from "../../data/demo-projects";
import type { SamplePhase, SampleTexts, TitledText } from "../sample-texts";
import { workNotes } from "../shared/office-texts";

const titled = ({ title, about }: TitledText) => ({ title: title.ar, description: about.ar });

const published = (
  phase: SamplePhase,
  day: number,
  { role, status }: Pick<DemoPhase["team"][number], "role" | "status">,
): DemoPhase => ({
  ...titled(phase),
  day,
  publish: true,
  team: [{ role, note: phase.note.ar, status }],
});

const joined = (phase: DemoPhase, note: string): DemoPhase => ({
  ...phase,
  team: [...phase.team, { role: "account_manager", note, status: "todo" }],
});

/** Eight projects across the five clients, in every state, dated around today. */
export const projectsOf = (texts: SampleTexts): DemoProject[] => [
  ...firstClientProjects(texts),
  ...secondClientProjects(texts),
  ...laterClientProjects(texts),
];

function firstClientProjects({ clients, projects }: SampleTexts): DemoProject[] {
  const { main, finished } = projects;
  const client = clients.first.name.ar;
  return [
    {
      client,
      ...titled(main),
      start: -35,
      end: 50,
      status: "active",
      progress: 55,
      manager: "account_manager",
      members: ["super_admin", "admin"],
      phases: [
        published(main.phases[0], -21, { role: "admin", status: "done" }),
        joined(
          published(main.phases[1], 2, { role: "super_admin", status: "in_progress" }),
          workNotes.review.ar,
        ),
        published(main.phases[2], 24, { role: "admin", status: "todo" }),
        { ...titled(main.draftPhase), day: null, publish: false, team: [] },
      ],
    },
    {
      client,
      ...titled(finished),
      start: -120,
      end: -60,
      status: "completed",
      progress: 100,
      manager: "account_manager",
      members: [],
      phases: [],
    },
  ];
}

function secondClientProjects({ clients, projects }: SampleTexts): DemoProject[] {
  const { inReview, planned } = projects;
  const client = clients.second.name.ar;
  return [
    {
      client,
      ...titled(inReview),
      start: -40,
      end: 7,
      status: "review",
      progress: 85,
      manager: "account_manager",
      members: ["admin"],
      phases: [
        published(inReview.phases[0], -18, { role: "admin", status: "done" }),
        joined(
          published(inReview.phases[1], 5, { role: "admin", status: "in_progress" }),
          workNotes.approval.ar,
        ),
      ],
    },
    {
      client,
      ...titled(planned),
      start: 14,
      end: 75,
      status: "planning",
      progress: 0,
      manager: "account_manager",
      members: [],
      phases: [],
    },
  ];
}

function laterClientProjects({ clients, projects }: SampleTexts): DemoProject[] {
  const { launch, build, ongoing, early } = projects;
  return [
    {
      client: clients.third.name.ar,
      ...titled(launch),
      start: -25,
      end: 40,
      status: "active",
      progress: 40,
      manager: "super_admin",
      members: ["admin"],
      phases: [
        published(launch.phases[0], -9, { role: "super_admin", status: "done" }),
        published(launch.phases[1], 4, { role: "admin", status: "in_progress" }),
        published(launch.phases[2], 16, { role: "super_admin", status: "todo" }),
      ],
    },
    {
      client: clients.fourth.name.ar,
      ...titled(build),
      start: -30,
      end: 30,
      status: "active",
      progress: 65,
      manager: "account_manager",
      members: ["admin"],
      phases: [
        published(build.phases[0], -6, { role: "account_manager", status: "done" }),
        published(build.phases[1], 9, { role: "admin", status: "in_progress" }),
      ],
    },
    {
      client: clients.fourth.name.ar,
      ...titled(ongoing),
      start: -10,
      end: 80,
      status: "active",
      progress: 30,
      manager: "account_manager",
      members: [],
      phases: [],
    },
    {
      client: clients.fifth.name.ar,
      ...titled(early),
      start: -75,
      end: -45,
      status: "completed",
      progress: 100,
      manager: null,
      members: [],
      phases: [],
    },
  ];
}
