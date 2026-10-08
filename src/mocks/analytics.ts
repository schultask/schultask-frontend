// ANALYTICS — org-wide learning numbers, with empty and error states, and report export.
// Screens: /analytics (+ Loading, Empty, Error), Export report dialog
//
// EXISTING:  GET /analytics/org-overview  → AnalyticsOrgOverview {activeLearners, completionRate,
//            coursesInProgress, dau[], courseCompletion[]}   (reads rollup tables only, never raw events)
//            GET /analytics/course/:id (CourseStatsPoint[])
// PROPOSED:  extra query (?days&teamId&courseId) and extra fields — see AnalyticsOverview in types/proposed.ts ·
//            POST /reports/export
//
// Every number below is derived from the assignment model in people.ts, so tiles, funnel, team and course
// tables cannot drift: 167 assigned, 122 completed (73%), 14 overdue, 31 in progress. DAU is capped by
// the company size (48 people; 42 active on the last day). Known design mismatches (PLAN.md §11.6): the
// design shows 400 assigned, 78%, 128 active learners and "23 courses in progress", which cannot be true
// for 48 people; `coursesInProgress` here follows the real backend definition (enrolled > completed).
//
// Derived in the UI, NOT sent: peak day, daily average, weekend dip, "Biggest drop is between …",
// funnel percentages, "+12%" deltas (computed from `previous`).
import type { ApiErrorBody, AnalyticsOverview, ExportReportRequest, ExportReportResponse } from "@/types/proposed";
import { COURSES, COURSE_ID, TEAMS } from "./base";
import { assignmentTotals, enrolledByCourse } from "./people";

// Enrolled/completed come from the assignment model in people.ts. A draft course has no enrolments —
// the design's "Remote work security: Draft, 18 enrolled" is impossible without Course.version.
const AVG_PROGRESS: Record<string, number> = {
  [COURSE_ID.dsgvo]: 80,
  [COURSE_ID.phishing]: 78,
  [COURSE_ID.workplaceSafety]: 35,
  [COURSE_ID.gdprSupport]: 88,
  [COURSE_ID.aiAtWork]: 91,
  [COURSE_ID.onboarding]: 100,
  [COURSE_ID.fireSafety]: 94,
  [COURSE_ID.agg]: 100,
  [COURSE_ID.remoteWork]: 0,
};
const courseCompletion = COURSES.map((c) => {
  const { enrolled = 0, completed = 0 } = enrolledByCourse[c.id] ?? {};
  return {
    courseId: c.id,
    title: c.title,
    enrolledCount: enrolled,
    completedCount: completed,
    avgProgressPct: AVG_PROGRESS[c.id] ?? 0,
    status: c.status,
  };
}).sort((x, y) => y.enrolledCount - x.enrolledCount);
const { assigned: enrolled, completed } = assignmentTotals; // 167 / 122

// 30 days, 2026-09-03 … 2026-10-02 for a company of 48 people. Weekends dip; the last day is "active today".
const DAU = [98, 104, 58, 54, 101, 108, 112, 106, 99, 61, 57, 110, 115, 118, 113, 107, 63, 59, 116, 121, 124, 119, 111, 66, 62, 122, 129, 132, 126, 128].map((n) => Math.round(n * 0.33));
const dau = DAU.map((count, i) => ({
  date: new Date(Date.UTC(2026, 8, 3 + i)).toISOString().slice(0, 10),
  count,
}));

export const analyticsOverview = {
  activeLearners: dau[dau.length - 1].count, // 42 of 48
  completionRate: Math.round((completed / enrolled) * 1000) / 10, // 73.1
  coursesInProgress: courseCompletion.filter((c) => c.enrolledCount > c.completedCount).length, // 6
  dau,
  courseCompletion,
  period: { from: "2026-09-03", to: "2026-10-02", days: 30 },
  previous: { activeLearners: 38, completionRate: 68, coursesInProgress: 3, avgProgressPct: 69 },
  avgProgressPct: Math.round(courseCompletion.reduce((n, c) => n + c.enrolledCount * c.avgProgressPct, 0) / enrolled),
  // assigned ≥ started ≥ halfway ≥ completed; the biggest drop (halfway → completed) is derived by the UI
  funnel: { assigned: enrolled, started: Math.round(enrolled * 0.97), halfway: Math.round(enrolled * 0.85), completed },
  // Illustrative team rates; Sales is low because it has two fresh assignments.
  teams: [
    { teamId: "t_dev", name: TEAMS[0].name, learnerCount: TEAMS[0].memberCount, completionRate: 85 },
    { teamId: "t_sales", name: TEAMS[1].name, learnerCount: TEAMS[1].memberCount, completionRate: 52 },
    { teamId: "t_support", name: TEAMS[2].name, learnerCount: TEAMS[2].memberCount, completionRate: 68 },
    { teamId: "t_ops", name: TEAMS[3].name, learnerCount: TEAMS[3].memberCount, completionRate: 75 },
  ],
  hasData: true,
} satisfies AnalyticsOverview;

/** Totals other mocks reuse (admin-dashboard.ts) so tiles and the quarter ring cannot drift. */
export const analyticsTotals = { ...assignmentTotals, completionRate: analyticsOverview.completionRate };

// ── Empty: a company with no learning events yet. Tiles render "—"; the UI shows the 3-step empty card. ──
export const analyticsOverviewEmpty = {
  activeLearners: 0,
  completionRate: 0,
  coursesInProgress: 0,
  dau: [],
  courseCompletion: [],
  period: analyticsOverview.period,
  previous: { activeLearners: 0, completionRate: 0, coursesInProgress: 0, avgProgressPct: 0 },
  avgProgressPct: 0,
  funnel: { assigned: 0, started: 0, halfway: 0, completed: 0 },
  teams: [],
  hasData: false,
} satisfies AnalyticsOverview;

// ── Error: GET /analytics/org-overview → 500; the UI shows the error card with Retry. Loading = client state. ──
export const analyticsError = {
  statusCode: 500,
  error: "Internal Server Error",
  message: "Could not load analytics.",
  code: "analytics_unavailable",
} satisfies ApiErrorBody;

// ── POST /reports/export ──
// PRIVACY: pseudonymise defaults to true (names replaced with IDs). Only the audit role may send false,
// and that choice is written to the audit log.
export const exportRequest = {
  type: "completion_by_person",
  period: "last_12_months",
  format: "csv",
  pseudonymise: true,
} satisfies ExportReportRequest;

export const exportReady = {
  status: "ready",
  fileName: "completion-2026-10.csv",
  sizeBytes: 12288,
  downloadUrl: "https://api.schultask.eu/reports/download/rpt_mock",
  expiresAt: "2026-10-10T08:30:00.000Z",
} satisfies ExportReportResponse;
/** Over 10,000 rows → runs in the background, link arrives by email. */
export const exportEmailed = { status: "emailed", reason: "over_10000_rows" } satisfies ExportReportResponse;
/** No completions in the period → export disabled with a hint. */
export const exportEmpty = { status: "empty" } satisfies ExportReportResponse;
