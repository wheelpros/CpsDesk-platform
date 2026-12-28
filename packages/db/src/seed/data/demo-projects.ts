import { sampleSets } from "../showcase";

export type DemoRole = "director" | "account_manager" | "super_admin" | "admin";

export interface DemoPhase {
  title: string;
  /** Days from today; null for an undated phase. */
  day: number | null;
  publish: boolean;
  description: string;
  team: { role: DemoRole; note: string; status: "todo" | "in_progress" | "done" }[];
}

export interface DemoProject {
  client: string;
  title: string;
  description: string;
  /** Days from today. */
  start: number;
  end: number;
  status: "planning" | "active" | "review" | "completed";
  progress: number;
  manager: DemoRole | null;
  members: DemoRole[];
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

/** Each demo agency's projects, by subdomain. */
export const demoProjects: Record<string, DemoProject[]> = {
  acme: ENGLISH,
  beta: ARABIC,
  demo: sampleSets.marketing_agency.projects,
};
