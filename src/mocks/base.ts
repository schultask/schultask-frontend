// SHARED BASE DATASET — the single source of ids and facts every other mock file builds on.
// Not an endpoint. If a number or name appears on two screens, it comes from here so the screens
// cannot disagree. Real ids are UUIDs; readable ids are used here so a mock is easy to trace.
//
// Canonical story (resolves the contradictions in the Figma frames — see PLAN.md §11.6):
//   Northwind GmbH, 48 people (47 learners/managers + 1 admin), 50-seat Team plan.
//   Anna Schneider (Sales) is the signed-in learner, Julia Hartmann (Operations) the admin.
//   "Data protection basics (DSGVO)" = 3 modules, 5 lessons, 38 min, due 2026-10-15.
//   Anna has finished lessons 1–2 (16 min) → 2 of 5 = 40%, 22 min left.
//   Who is assigned what lives in people.ts (ASSIGNMENT_SEEDS); analytics, the admin dashboard and the
//   catalog all derive their counts from it, so they cannot disagree.
import type { Course } from "@/types/shared";
import type {
  CourseCardFields,
  CourseCategory,
  CourseSummary,
  Language,
  PersonRow,
  Role,
  Team,
} from "@/types/proposed";

/** "Now" for every time-relative field. Learner screens in the design are dated Saturday 3 Oct 2026. */
export const NOW = "2026-10-03T08:30:00.000Z";
export const TODAY = "2026-10-03";

export const ORG = {
  id: "org_northwind",
  name: "Northwind GmbH",
  logoUrl: null as string | null,
  contactEmail: "training@northwind.de",
  timeZone: "Europe/Berlin",
  defaultLanguage: "de" as Language,
  learnerCount: 48,
  seats: 50,
  seatsUsed: 48, // active learners + admins; pending invites do not count
} as const;

export const TEAMS: Team[] = [
  { id: "t_dev", name: "Development", memberCount: 12 },
  { id: "t_sales", name: "Sales", memberCount: 16 },
  { id: "t_support", name: "Support", memberCount: 11 },
  { id: "t_ops", name: "Operations", memberCount: 9 },
];
const team = (id: string) => {
  const t = TEAMS.find((x) => x.id === id);
  return t ? { id: t.id, name: t.name } : null;
};

type PersonSeed = {
  id: string;
  name: string;
  role: Role;
  teamId: string;
  assignedCount: number;
  avgProgressPct: number | null;
  lastActiveAt: string | null;
};
const PEOPLE_SEEDS: PersonSeed[] = [
  { id: "u_anna", name: "Anna Schneider", role: "learner", teamId: "t_sales", assignedCount: 3, avgProgressPct: 47, lastActiveAt: "2026-10-03T07:50:00.000Z" },
  { id: "u_tom", name: "Tom Becker", role: "learner", teamId: "t_sales", assignedCount: 3, avgProgressPct: 67, lastActiveAt: "2026-10-02T15:10:00.000Z" },
  { id: "u_julia", name: "Julia Hartmann", role: "admin", teamId: "t_ops", assignedCount: 0, avgProgressPct: null, lastActiveAt: "2026-10-03T08:05:00.000Z" },
  { id: "u_max", name: "Max Schulz", role: "learner", teamId: "t_support", assignedCount: 4, avgProgressPct: 75, lastActiveAt: "2026-10-01T09:40:00.000Z" },
  { id: "u_jana", name: "Jana Klein", role: "learner", teamId: "t_support", assignedCount: 4, avgProgressPct: 60, lastActiveAt: "2026-10-03T06:20:00.000Z" },
  { id: "u_finn", name: "Finn Weber", role: "learner", teamId: "t_ops", assignedCount: 3, avgProgressPct: 50, lastActiveAt: "2026-09-28T13:00:00.000Z" },
  { id: "u_lea", name: "Lea Hartmann", role: "learner", teamId: "t_sales", assignedCount: 3, avgProgressPct: 33, lastActiveAt: "2026-09-21T10:30:00.000Z" },
  { id: "u_lena", name: "Lena Fischer", role: "learner", teamId: "t_dev", assignedCount: 4, avgProgressPct: 80, lastActiveAt: "2026-09-30T16:45:00.000Z" },
  { id: "u_jonas", name: "Jonas Weber", role: "learner", teamId: "t_support", assignedCount: 4, avgProgressPct: 78, lastActiveAt: "2026-10-02T11:25:00.000Z" },
  { id: "u_mira", name: "Mira Hoffmann", role: "manager", teamId: "t_ops", assignedCount: 3, avgProgressPct: 60, lastActiveAt: "2026-10-02T09:00:00.000Z" },
  { id: "u_tarek", name: "Tarek Aydin", role: "learner", teamId: "t_support", assignedCount: 4, avgProgressPct: 31, lastActiveAt: "2026-09-29T14:15:00.000Z" },
  { id: "u_nina", name: "Nina Roth", role: "learner", teamId: "t_dev", assignedCount: 4, avgProgressPct: 85, lastActiveAt: "2026-10-03T07:10:00.000Z" },
];
const emailOf = (name: string) =>
  `${name.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/\s+/g, ".")}@northwind.de`;

/** First 12 of 48 — what GET /users?page=1 returns. */
export const PEOPLE: PersonRow[] = PEOPLE_SEEDS.map((p) => ({
  id: p.id,
  name: p.name,
  email: emailOf(p.name),
  role: p.role,
  team: team(p.teamId),
  assignedCount: p.assignedCount,
  avgProgressPct: p.avgProgressPct,
  lastActiveAt: p.lastActiveAt,
  status: "active",
}));
export const personById = (id: string) => {
  const p = PEOPLE.find((x) => x.id === id);
  if (!p) throw new Error(`mock: unknown person ${id}`);
  return p;
};
export const ANNA = personById("u_anna");
export const JULIA = personById("u_julia");

// ─────────────────────────── courses ───────────────────────────

export const COURSE_ID = {
  dsgvo: "crs_dsgvo",
  phishing: "crs_phishing",
  workplaceSafety: "crs_workplace_safety",
  onboarding: "crs_onboarding",
  gdprSupport: "crs_gdpr_support",
  remoteWork: "crs_remote_work",
  fireSafety: "crs_fire_safety",
  aiAtWork: "crs_ai_at_work",
  agg: "crs_agg",
  // catalog-only (not yet licensed by Northwind)
  safeAi: "crs_safe_ai",
  infoSec: "crs_info_sec",
  customerData: "crs_customer_data",
  // in-flight Course Studio draft ("AI at work" in the design — renamed, see PLAN.md §11.6)
  studioDraft: "crs_studio_practical_ai",
} as const;

type CourseSeed = {
  id: string;
  title: string;
  description: string;
  status: Course["status"];
  aiGenerated: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
} & CourseCardFields;

const card = (
  category: CourseCategory,
  moduleCount: number,
  lessonCount: number,
  durationMinutes: number,
  languages: Language[],
  difficulty: CourseCardFields["difficulty"] = "beginner",
): CourseCardFields => ({ category, difficulty, moduleCount, lessonCount, durationMinutes, languages });

export const COURSE_SEEDS: CourseSeed[] = [
  {
    id: COURSE_ID.dsgvo,
    title: "Data protection basics (DSGVO)",
    description:
      "What counts as personal data, which reasons allow you to process it, and what to do when someone asks for their data.",
    status: "published",
    aiGenerated: false,
    createdBy: "u_julia",
    createdAt: "2026-08-12T09:00:00.000Z",
    updatedAt: "2026-09-28T10:00:00.000Z",
    ...card("data_protection", 3, 5, 38, ["de", "en"]),
  },
  {
    id: COURSE_ID.phishing,
    title: "Phishing awareness",
    description: "Spot fake emails and links, and know what to do when you are unsure.",
    status: "published",
    aiGenerated: false,
    createdBy: "u_julia",
    createdAt: "2026-08-14T09:00:00.000Z",
    updatedAt: "2026-09-10T10:00:00.000Z",
    ...card("security", 4, 7, 30, ["de", "en"]),
  },
  {
    id: COURSE_ID.workplaceSafety,
    title: "Workplace safety",
    description: "Fire safety, first aid and safe working habits in the office and on site.",
    status: "published",
    aiGenerated: false,
    createdBy: "u_julia",
    createdAt: "2026-08-20T09:00:00.000Z",
    updatedAt: "2026-09-01T10:00:00.000Z",
    ...card("safety", 6, 11, 55, ["de"]),
  },
  {
    id: COURSE_ID.onboarding,
    title: "Onboarding essentials",
    description: "Everything a new colleague needs in the first two weeks.",
    status: "published",
    aiGenerated: false,
    createdBy: "u_julia",
    createdAt: "2026-07-02T09:00:00.000Z",
    updatedAt: "2026-09-18T10:00:00.000Z",
    ...card("hr_and_law", 4, 8, 40, ["de", "en"]),
  },
  {
    id: COURSE_ID.gdprSupport,
    title: "GDPR for support teams",
    description: "Handling customer data requests correctly in daily support work.",
    status: "published",
    aiGenerated: false,
    createdBy: "u_julia",
    createdAt: "2026-08-25T09:00:00.000Z",
    updatedAt: "2026-09-05T10:00:00.000Z",
    ...card("data_protection", 3, 6, 35, ["en"], "intermediate"),
  },
  {
    id: COURSE_ID.remoteWork,
    title: "Remote work security",
    description: "Keeping devices, networks and data safe when you work away from the office.",
    status: "draft",
    aiGenerated: true,
    createdBy: "u_julia",
    createdAt: "2026-09-29T09:00:00.000Z",
    updatedAt: "2026-10-02T16:00:00.000Z",
    ...card("security", 3, 9, 32, ["en"]),
  },
  {
    id: COURSE_ID.fireSafety,
    title: "Fire safety basics",
    description: "Evacuation routes, extinguishers and what to do when the alarm sounds.",
    status: "published",
    aiGenerated: false,
    createdBy: "u_julia",
    createdAt: "2026-07-15T09:00:00.000Z",
    updatedAt: "2026-08-30T10:00:00.000Z",
    ...card("safety", 3, 5, 25, ["de"]),
  },
  {
    id: COURSE_ID.aiAtWork,
    title: "AI at work",
    description: "Use AI tools safely and responsibly in everyday tasks.",
    status: "published",
    aiGenerated: true,
    createdBy: "u_julia",
    createdAt: "2026-09-01T09:00:00.000Z",
    updatedAt: "2026-09-20T10:00:00.000Z",
    ...card("ai_at_work", 3, 6, 30, ["de", "en"]),
  },
  {
    id: COURSE_ID.agg,
    title: "Anti-discrimination (AGG)",
    description: "Know the law, recognise discrimination and respond correctly.",
    status: "published",
    aiGenerated: false,
    createdBy: "u_julia",
    createdAt: "2026-06-10T09:00:00.000Z",
    updatedAt: "2026-08-02T10:00:00.000Z",
    ...card("hr_and_law", 4, 8, 30, ["de"]),
  },
];

/** Stored `Course` rows, exactly as the existing GET /courses returns them. */
export const COURSES: Course[] = COURSE_SEEDS.map((c) => ({
  id: c.id,
  orgId: ORG.id,
  title: c.title,
  description: c.description,
  status: c.status,
  aiGenerated: c.aiGenerated,
  thumbnailKey: null,
  createdBy: c.createdBy,
  createdAt: c.createdAt,
  updatedAt: c.updatedAt,
}));
export const courseById = (id: string): Course => {
  const c = COURSES.find((x) => x.id === id);
  if (!c) throw new Error(`mock: unknown course ${id}`);
  return c;
};
export const cardById = (id: string): CourseCardFields => {
  const { category, difficulty, moduleCount, lessonCount, durationMinutes, languages } = (() => {
    const s = COURSE_SEEDS.find((x) => x.id === id);
    if (!s) throw new Error(`mock: unknown course ${id}`);
    return s;
  })();
  return { category, difficulty, moduleCount, lessonCount, durationMinutes, languages };
};
export const courseWithCard = (id: string) => ({ ...courseById(id), ...cardById(id) });

/** Catalog courses Northwind has not (yet) licensed — they exist only as platform-owned catalog entries. */
export const CATALOG_ONLY_SEEDS: CourseSummary[] = [
  {
    id: COURSE_ID.safeAi,
    title: "Safe use of AI tools",
    description: "Use AI at work without leaking data or trusting wrong answers.",
    ...card("ai_at_work", 4, 8, 35, ["de", "en"]),
  },
  {
    id: COURSE_ID.infoSec,
    title: "Information security basics",
    description: "Passwords, devices, remote work and what to do after an incident.",
    ...card("security", 5, 10, 45, ["de", "en"]),
  },
  {
    id: COURSE_ID.customerData,
    title: "Customer data handling",
    description: "What you may store, share and delete when you work with customer data.",
    ...card("data_protection", 3, 6, 25, ["de"]),
  },
];

/** Works for org-owned and catalog-only courses. */
export const courseSummary = (id: string): CourseSummary => {
  const seed = COURSE_SEEDS.find((x) => x.id === id);
  if (seed) return { id: seed.id, title: seed.title, description: seed.description, ...cardById(id) };
  const only = CATALOG_ONLY_SEEDS.find((x) => x.id === id);
  if (!only) throw new Error(`mock: unknown course ${id}`);
  return only;
};
