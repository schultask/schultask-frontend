// ADMIN DASHBOARD — the company overview an admin sees first, and first-run onboarding for a new company.
// Screens: /admin (Dashboard), /admin (first-run onboarding for a new company)
//
// EXISTING:  GET /analytics/org-overview (see analytics.ts) · GET /analytics/needs-attention
//            (array of NeedsAttentionRow, `limit` default 10, sorted by daysOverdue desc)
// PROPOSED:  GET /analytics/admin-summary · POST /reminders · GET/PATCH /company/onboarding
//
// The dashboard composes: admin-summary (KPI tiles, quarter ring, recent activity) +
// org-overview (activity chart, course table) + needs-attention (list). "Remind all 14" uses
// `quarter.overdue` for the count and POST /reminders { scope: "all_overdue" }.
//
// Derived in the UI, NOT sent: "78% of assigned learning", "14 learners are overdue", peak day /
// daily average / weekend dip (from `dau`), "12 min ago".
//
// Open design contradiction (PLAN.md §11.6): Jonas W. is shown both as "completed Phishing awareness"
// and as overdue on Phishing awareness. The mock has him complete "AI at work" (assigned to Support).
// The four needs-attention rows come from the four overdue assignments in people.ts (5 + 4 + 3 + 2 = 14).
import type { NeedsAttentionRow } from "@/types/shared";
import type {
  AdminSummary,
  OnboardingState,
  SendRemindersRequest,
  SendRemindersResponse,
} from "@/types/proposed";
import { COURSES, COURSE_ID, ORG } from "./base";
import { analyticsTotals } from "./analytics";

export const adminSummary = {
  company: { name: ORG.name, learnerCount: ORG.learnerCount },
  // completed + inProgress + overdue = assigned (122 + 31 + 14 = 167), from the assignment model
  quarter: {
    label: "2026-Q4",
    assigned: analyticsTotals.assigned,
    completed: analyticsTotals.completed,
    inProgress: analyticsTotals.assigned - analyticsTotals.completed - analyticsTotals.overdue,
    overdue: analyticsTotals.overdue,
  },
  completionRate: analyticsTotals.completionRate,
  overdueAssignments: analyticsTotals.overdue,
  publishedCourses: COURSES.filter((c) => c.status === "published").length,
  aiDraftsWaiting: 3,
  delta: { activeLearnersPct: 12, completionRatePts: 4, newOverdue: 3, newPublishedCourses: 2 },
  recentActivity: [
    { id: "act_1", type: "course_completed", at: "2026-10-03T08:18:00.000Z", actorName: "Jonas W.", courseTitle: "AI at work", count: null, daysOverdue: null },
    { id: "act_2", type: "learners_assigned", at: "2026-10-02T08:00:00.000Z", actorName: null, courseTitle: "Workplace safety", count: 16, daysOverdue: null },
    { id: "act_3", type: "ai_draft_ready", at: "2026-10-03T05:30:00.000Z", actorName: null, courseTitle: "Remote work security", count: null, daysOverdue: null },
    { id: "act_4", type: "learner_overdue", at: "2026-10-02T09:00:00.000Z", actorName: "Lena F.", courseTitle: "Data protection basics (DSGVO)", count: null, daysOverdue: 6 },
  ],
  onboarding: null,
} satisfies AdminSummary;

// ── GET /analytics/needs-attention?limit=4 (EXISTING shape; due dates are YYYY-MM-DD) ──
export const needsAttention = [
  { userId: "u_lena", userName: "Lena Fischer", courseId: COURSE_ID.dsgvo, courseTitle: "Data protection basics (DSGVO)", dueDate: "2026-09-27", daysOverdue: 6, progressPct: 20, status: "in_progress" },
  { userId: "u_jonas", userName: "Jonas Weber", courseId: COURSE_ID.phishing, courseTitle: "Phishing awareness", dueDate: "2026-09-29", daysOverdue: 4, progressPct: 52, status: "in_progress" },
  { userId: "u_mira", userName: "Mira Hoffmann", courseId: COURSE_ID.workplaceSafety, courseTitle: "Workplace safety", dueDate: "2026-09-30", daysOverdue: 3, progressPct: 44, status: "in_progress" },
  { userId: "u_tarek", userName: "Tarek Aydin", courseId: COURSE_ID.gdprSupport, courseTitle: "GDPR for support teams", dueDate: "2026-10-01", daysOverdue: 2, progressPct: 0, status: "not_started" },
] satisfies NeedsAttentionRow[];

// ── POST /reminders ──
export const remindOne = { scope: "people", userIds: ["u_lena"], courseId: COURSE_ID.dsgvo } satisfies SendRemindersRequest;
export const remindAll = { scope: "all_overdue" } satisfies SendRemindersRequest;
export const remindAllResponse = { sent: 14 } satisfies SendRemindersResponse;

// ── First-run onboarding (a NEW company, not Northwind) ──
// Shown instead of the dashboard until step 3 is done or "Skip setup" is chosen. Step 3 stays locked
// until a course is licensed. Time left is a fixed estimate per step, not measured.
export const onboardingStep2Active = {
  skipped: false,
  steps: [
    { step: "add_team", done: true, result: "12 people invited from a CSV" },
    { step: "pick_course", done: false, result: null },
    { step: "assign", done: false, result: null },
  ],
  invites: { sent: 12, accepted: 9, pending: 3 },
  licensedCourseId: null,
} satisfies OnboardingState;

export const onboardingStep3Active = {
  ...onboardingStep2Active,
  steps: [
    onboardingStep2Active.steps[0],
    { step: "pick_course", done: true, result: "Data protection basics (DSGVO) added" },
    { step: "assign", done: false, result: null },
  ],
  licensedCourseId: COURSE_ID.dsgvo,
} satisfies OnboardingState;

export const onboardingAllDone = {
  ...onboardingStep3Active,
  steps: [
    onboardingStep3Active.steps[0],
    onboardingStep3Active.steps[1],
    { step: "assign", done: true, result: "First assignment sent to 9 people" },
  ],
} satisfies OnboardingState;

/** PATCH /company/onboarding { skipped: true } → admins then see a small setup reminder on the dashboard. */
export const onboardingSkipRequest = { skipped: true } as const;
