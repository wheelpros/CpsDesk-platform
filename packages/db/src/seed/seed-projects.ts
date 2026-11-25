import { and, eq, sql } from "drizzle-orm";
import {
  clientAccounts,
  phaseAssignmentEvents,
  phaseAssignments,
  phaseTeammates,
  projectMembers,
  projectPhases,
  projects,
  users,
} from "../schema";
import { withTenant, type Db, type TenantTx } from "../client";

type Role = "director" | "account_manager" | "super_admin" | "admin";

interface DemoPhase {
  title: string;
  /** Days from today; null for an undated phase. */
  day: number | null;
  publish: boolean;
  description: string;
  team: { role: Role; note: string; status: "todo" | "in_progress" | "done" }[];
}

interface DemoProject {
  client: string;
  title: string;
  description: string;
  /** Days from today. */
  start: number;
  end: number;
  status: "planning" | "active" | "review" | "completed";
  progress: number;
  manager: Role | null;
  members: Role[];
  phases: DemoPhase[];
}

const ENGLISH: DemoProject[] = [
  {
    client: "Northwind Trading",
    title: "Website relaunch",
    description: "A new storefront and a refreshed brand for the spring catalogue.",
    start: -20,
    end: 60,
    status: "active",
    progress: 45,
    manager: "account_manager",
    members: ["super_admin"],
    phases: [
      {
        title: "Discovery workshop",
        day: -14,
        publish: true,
        description: "<p>Goals, audiences and the <strong>must-have</strong> pages.</p>",
        team: [{ role: "super_admin", note: "Runs the workshop", status: "done" }],
      },
      {
        title: "Homepage design",
        day: 0,
        publish: true,
        description: "<p>Hero, navigation and footer in two directions.</p>",
        team: [
          { role: "super_admin", note: "Layouts", status: "in_progress" },
          { role: "admin", note: "Copy and imagery", status: "todo" },
        ],
      },
      {
        title: "Build and content entry",
        day: 12,
        publish: true,
        description: "<p>Templates, products and the first 40 pages.</p>",
        team: [{ role: "admin", note: "Content entry", status: "todo" }],
      },
      {
        title: "Launch checklist",
        day: null,
        publish: false,
        description: "<p>Redirects, analytics and the go-live call.</p>",
        team: [],
      },
    ],
  },
  {
    client: "Northwind Trading",
    title: "Autumn campaign",
    description: "Email and social for the autumn range.",
    start: 30,
    end: 90,
    status: "planning",
    progress: 0,
    manager: "account_manager",
    members: [],
    phases: [],
  },
  {
    client: "Blue Dune Cafe",
    title: "Menu refresh",
    description: "New printed menus and a matching web page.",
    start: -60,
    end: -10,
    status: "completed",
    progress: 100,
    manager: null,
    members: [],
    phases: [],
  },
];

const ARABIC: DemoProject[] = [
  {
    client: "مطاعم الواحة",
    title: "إطلاق الموقع الجديد",
    description: "موقع جديد للحجوزات وقائمة الطعام بالعربية والإنجليزية.",
    start: -10,
    end: 45,
    status: "active",
    progress: 30,
    manager: "account_manager",
    members: [],
    phases: [
      {
        title: "ورشة التخطيط",
        day: -7,
        publish: true,
        description: "<p>الأهداف والجمهور والصفحات الأساسية.</p>",
        team: [{ role: "account_manager", note: "إدارة الورشة", status: "done" }],
      },
      {
        title: "تصميم الصفحة الرئيسية",
        day: 3,
        publish: true,
        description: "<p>واجهة الحجز وقائمة الطعام.</p>",
        team: [{ role: "account_manager", note: "مراجعة التصميم", status: "in_progress" }],
      },
      {
        title: "مسودة خطة الإطلاق",
        day: null,
        publish: false,
        description: "<p>قائمة مهام يوم الإطلاق.</p>",
        team: [],
      },
    ],
  },
];

const dayFrom = (days: number) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

/**
 * Demo projects for each agency, dated around today so the calendars show
 * something. A project already there (by client and title) is left alone.
 */
export async function seedProjects(db: Db, agencyId: string, subdomain: string) {
  const demos = subdomain === "beta" ? ARABIC : ENGLISH;
  await withTenant(db, agencyId, async (tx) => {
    for (const demo of demos) await seedProject(tx, agencyId, subdomain, demo);
  });
}

async function seedProject(tx: TenantTx, agencyId: string, subdomain: string, demo: DemoProject) {
  const [client] = await tx
    .select({ id: clientAccounts.id })
    .from(clientAccounts)
    .where(eq(clientAccounts.name, demo.client));
  if (!client) return;
  const [existing] = await tx
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.clientAccountId, client.id), eq(projects.title, demo.title)));
  if (existing) return;

  const staffId = async (role: Role) => {
    const email = `${role.replaceAll("_", "-")}@${subdomain}.test`;
    const [row] = await tx
      .select({ id: users.id })
      .from(users)
      .where(sql`lower(${users.email}) = ${email}`);
    return row!.id;
  };
  const director = await staffId("director");
  const [project] = await tx
    .insert(projects)
    .values({
      agencyId,
      clientAccountId: client.id,
      title: demo.title,
      description: demo.description,
      startDate: dayFrom(demo.start),
      endDate: dayFrom(demo.end),
      status: demo.status,
      progress: demo.progress,
      managerUserId: demo.manager ? await staffId(demo.manager) : null,
      createdBy: director,
    })
    .returning({ id: projects.id });
  for (const role of demo.members) {
    await tx
      .insert(projectMembers)
      .values({ agencyId, projectId: project!.id, userId: await staffId(role) });
  }
  for (const phase of demo.phases) {
    const [row] = await tx
      .insert(projectPhases)
      .values({
        agencyId,
        projectId: project!.id,
        title: phase.title,
        description: phase.description,
        date: phase.day === null ? null : dayFrom(phase.day),
        status: phase.publish ? "published" : "draft",
        isComplete: phase.team.length > 0 && phase.team.every((t) => t.status === "done"),
        createdBy: director,
        clientNotifiedAt: phase.publish && (phase.day ?? 0) <= 0 ? new Date() : null,
      })
      .returning({ id: projectPhases.id });
    for (const teammate of phase.team) {
      const userId = await staffId(teammate.role);
      await tx.insert(phaseTeammates).values({ agencyId, phaseId: row!.id, userId });
      await tx.insert(phaseAssignments).values({
        agencyId,
        phaseId: row!.id,
        userId,
        workNote: teammate.note,
        status: teammate.status,
      });
      await tx
        .insert(phaseAssignmentEvents)
        .values({ agencyId, phaseId: row!.id, userId, status: teammate.status });
    }
  }
}
