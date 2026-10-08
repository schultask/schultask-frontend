// PEOPLE, TEAMS & ASSIGNMENTS — who is in the company and who has to complete what.
// Screens: /admin/people, /admin/assignments (+ Assign course dialog)
//
// EXISTING:  GET /users → flat, unpaginated [{ id, name, email, createdAt }] (see `usersExisting`) ·
//            POST /users (invite; body is name,email,password,role — the admin sets the invitee's password)
//            GET /assignments (Assignment + targets) · POST /assignments { courseId, dueDate?, userIds[] }
// PROPOSED:  paginated/filterable GET /users · GET /teams · POST /invites (bulk, email-link invites replace
//            the existing POST /users which sets the password for the invitee) · assignment list view ·
//            teams as assignment targets (no Team model exists yet — dropped in Phase 5).
//
// PRIVACY: person rows carry totals only (assignedCount, avgProgressPct, lastActiveAt). They never
// contain quiz answers or per-question results — "your admin sees progress, never your answers".
// Seats: invited-but-not-accepted people do not count toward the plan's seat limit.
import type {
  AssignmentStatus,
  AssignmentsResponse,
  AssignmentTargetSummary,
  CreateAssignmentRequestV2,
  InviteRequest,
  InviteResponse,
  PeopleResponse,
  Team,
} from "@/types/proposed";
import { COURSE_ID, PEOPLE, TEAMS, courseById } from "./base";

// ── GET /users (EXISTING, today): flat array, no team/role/progress, no paging ──
export const usersExisting = PEOPLE.map((p) => ({ id: p.id, name: p.name, email: p.email, createdAt: "2026-08-01T09:00:00.000Z" }));

// ── GET /users?page=1 (PROPOSED) → page 1 of 48 (12 per page); 4 teams ──
export const people = {
  items: PEOPLE,
  total: 48,
  page: 1,
  pageSize: 12,
  teamsTotal: TEAMS.length,
} satisfies PeopleResponse;

/** GET /users?q=becker — search matches name or email. */
export const peopleSearchBecker = {
  items: PEOPLE.filter((p) => /becker/i.test(p.name)),
  total: 2,
  page: 1,
  pageSize: 12,
  teamsTotal: TEAMS.length,
} satisfies PeopleResponse;

/** GET /users?q=zzz — empty result. */
export const peopleNoResults = { items: [], total: 0, page: 1, pageSize: 12, teamsTotal: TEAMS.length } satisfies PeopleResponse;

// ── GET /teams ──
export const teams: Team[] = TEAMS;

// ── POST /invites ──
export const inviteRequest = {
  invites: [
    { email: "new.hire@northwind.de", name: "New Hire", role: "learner", teamId: "t_sales" },
    { email: "anna.schneider@northwind.de", role: "learner" },
  ],
} satisfies InviteRequest;
export const inviteResponse = {
  sent: 1,
  skipped: [{ email: "anna.schneider@northwind.de", reason: "already_member" }],
} satisfies InviteResponse;
/** Seat limit reached → 409 with code "seat_limit"; the UI links to "Add seats" (see settings.ts). */

// ── Assignment model: the single source for "who has to complete what" ──
// Targets are disjoint per course, so a course's enrolled count is the sum of its target sizes.
// analytics.ts, admin-dashboard.ts and catalog.ts import the totals below instead of restating them.
// Overdue = past the due date and not finished; the four overdue assignments here are exactly the ones
// behind the needs-attention list in admin-dashboard.ts (5 + 4 + 3 + 2 = 14).
const size = (...ids: string[]) => ids.reduce((n, id) => n + (TEAMS.find((t) => t.id === id)?.memberCount ?? 0), 0);
type Kind = AssignmentTargetSummary["kind"];
type AssignmentSeed = {
  id: string;
  courseId: string;
  target: { kind: Kind; label: string; memberCount: number };
  dueDate: string | null;
  completed: number;
  overdue: number;
  createdAt: string;
};
export const ASSIGNMENT_SEEDS: AssignmentSeed[] = [
  { id: "asg_safety_sales", courseId: COURSE_ID.workplaceSafety, target: { kind: "team", label: "Sales", memberCount: size("t_sales") }, dueDate: "2026-10-30", completed: 0, overdue: 0, createdAt: "2026-10-02T08:00:00.000Z" },
  { id: "asg_dsgvo_sales", courseId: COURSE_ID.dsgvo, target: { kind: "team", label: "Sales", memberCount: size("t_sales") }, dueDate: "2026-10-15", completed: 6, overdue: 0, createdAt: "2026-10-01T08:00:00.000Z" },
  { id: "asg_fire_ops", courseId: COURSE_ID.fireSafety, target: { kind: "team", label: "Operations", memberCount: size("t_ops") }, dueDate: "2026-10-20", completed: 8, overdue: 0, createdAt: "2026-09-28T08:00:00.000Z" },
  { id: "asg_ai_all", courseId: COURSE_ID.aiAtWork, target: { kind: "people", label: "Development, Sales, Support", memberCount: size("t_dev", "t_sales", "t_support") }, dueDate: null, completed: 35, overdue: 0, createdAt: "2026-09-25T08:00:00.000Z" },
  { id: "asg_gdpr_support", courseId: COURSE_ID.gdprSupport, target: { kind: "team", label: "Support", memberCount: size("t_support") }, dueDate: "2026-10-01", completed: 9, overdue: 2, createdAt: "2026-09-18T08:00:00.000Z" },
  { id: "asg_safety_ops", courseId: COURSE_ID.workplaceSafety, target: { kind: "team", label: "Operations", memberCount: size("t_ops") }, dueDate: "2026-09-30", completed: 6, overdue: 3, createdAt: "2026-09-16T08:00:00.000Z" },
  { id: "asg_phishing_support", courseId: COURSE_ID.phishing, target: { kind: "team", label: "Support", memberCount: size("t_support") }, dueDate: "2026-09-29", completed: 7, overdue: 4, createdAt: "2026-09-15T08:00:00.000Z" },
  { id: "asg_dsgvo_dev", courseId: COURSE_ID.dsgvo, target: { kind: "team", label: "Development", memberCount: size("t_dev") }, dueDate: "2026-09-27", completed: 7, overdue: 5, createdAt: "2026-09-12T08:00:00.000Z" },
  { id: "asg_agg_dev", courseId: COURSE_ID.agg, target: { kind: "team", label: "Development", memberCount: size("t_dev") }, dueDate: "2026-09-25", completed: 12, overdue: 0, createdAt: "2026-09-08T08:00:00.000Z" },
  { id: "asg_onboarding_dev", courseId: COURSE_ID.onboarding, target: { kind: "team", label: "Development", memberCount: size("t_dev") }, dueDate: "2026-09-20", completed: 12, overdue: 0, createdAt: "2026-09-05T08:00:00.000Z" },
  { id: "asg_dsgvo_rest", courseId: COURSE_ID.dsgvo, target: { kind: "people", label: "Support, Operations", memberCount: size("t_support", "t_ops") }, dueDate: "2026-09-15", completed: 20, overdue: 0, createdAt: "2026-08-20T08:00:00.000Z" },
];

/** Per course: how many people are assigned and how many finished. Draft courses have none. */
export const enrolledByCourse: Record<string, { enrolled: number; completed: number }> = {};
for (const a of ASSIGNMENT_SEEDS) {
  const row = (enrolledByCourse[a.courseId] ??= { enrolled: 0, completed: 0 });
  row.enrolled += a.target.memberCount;
  row.completed += a.completed;
}
export const assignmentTotals = {
  assigned: ASSIGNMENT_SEEDS.reduce((n, a) => n + a.target.memberCount, 0), // 167
  completed: ASSIGNMENT_SEEDS.reduce((n, a) => n + a.completed, 0), // 122
  overdue: ASSIGNMENT_SEEDS.reduce((n, a) => n + a.overdue, 0), // 14
};

const statusOf = (a: AssignmentSeed): AssignmentStatus =>
  a.overdue > 0 ? "overdue" : a.completed === a.target.memberCount ? "completed" : a.dueDate === null ? "no_due_date" : "on_track";

// ── GET /assignments (proposed list view). The whole set fits on one page here (11 of 11). ──
// Status is computed by the server from dueDate + completion.
export const assignments = {
  items: ASSIGNMENT_SEEDS.map((a) => ({
    id: a.id,
    courseId: a.courseId,
    courseTitle: courseById(a.courseId).title,
    target: a.target,
    dueDate: a.dueDate,
    completionPct: Math.round((a.completed / a.target.memberCount) * 100),
    overdueCount: a.overdue,
    status: statusOf(a),
    createdAt: a.createdAt,
  })),
  total: ASSIGNMENT_SEEDS.length,
  page: 1,
  pageSize: 20,
} satisfies AssignmentsResponse;

// ── POST /assignments (V2 body: teams + reminder). EXISTING body is { courseId, dueDate?, userIds[] }. ──
export const createAssignmentRequest = {
  courseId: COURSE_ID.dsgvo,
  dueDate: "2026-11-15",
  teamIds: ["t_sales"],
  userIds: ["u_max"],
  remindDaysBefore: 3,
} satisfies CreateAssignmentRequestV2;
/** Response is the created Assignment with targets (EXISTING). Emails go out within one minute, batched per person. */
export const createAssignmentResponse = {
  id: "asg_new",
  orgId: "org_northwind",
  courseId: COURSE_ID.dsgvo,
  dueDate: "2026-11-15T00:00:00.000Z",
  createdBy: "u_julia",
  createdAt: "2026-10-03T08:30:00.000Z",
  targets: [
    { assignmentId: "asg_new", userId: "u_max" },
    { assignmentId: "asg_new", userId: "u_anna" },
  ],
} as const;
