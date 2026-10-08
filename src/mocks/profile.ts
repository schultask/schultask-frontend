// PROFILE — the signed-in person and their notification feed.
// Screens: /profile (+ delete-account dialog), the notification bell menu on every page, the app shell header.
//
// PROPOSED: GET /me · PATCH /me · POST /me/export · DELETE /me ·
//           GET /notifications · POST /notifications/:id/read · POST /notifications/read-all
// (Existing GET /auth/me stays; /me is a superset used for language, team, opt-ins.)
//
// Privacy facts in these payloads:
//  - leaderboardOptIn is OFF by default (profile spec).
//  - Deleting an account is a soft delete now, purge after 30 days; issued certificates stay verifiable
//    but the public verify page shows "Name removed" (see certificates.ts).
import type {
  AppNotification,
  DataExportResponse,
  Me,
  NotificationsResponse,
} from "@/types/proposed";
import { ANNA, COURSE_ID, ORG, courseById } from "./base";

// ── GET /me ──
export const meLearner = {
  id: ANNA.id,
  orgId: ORG.id,
  name: ANNA.name,
  email: ANNA.email,
  role: "learner",
  language: "de",
  team: ANNA.team,
  org: { id: ORG.id, name: ORG.name, logoUrl: ORG.logoUrl },
  leaderboardOptIn: false,
  notifications: { assignmentEmails: true, reminders: true, weeklySummary: false },
} satisfies Me;

// ── POST /me/export → 202 ──
export const dataExportRequested = {
  status: "requested",
  emailedWithinMinutes: 10,
  linkValidDays: 7,
} satisfies DataExportResponse;

// ── DELETE /me → 204 (no body). Client sends { confirmEmail } and the server compares it to Me.email. ──

// ── GET /notifications — last 10 items from the last 30 days; unread = readAt null ──
const items: AppNotification[] = [
  {
    id: "n_1",
    type: "assigned",
    courseId: COURSE_ID.dsgvo,
    courseTitle: courseById(COURSE_ID.dsgvo).title,
    dueDate: "2026-10-15",
    createdAt: "2026-10-03T08:20:00.000Z",
    readAt: null,
    link: `/courses/${COURSE_ID.dsgvo}`,
  },
  {
    id: "n_2",
    type: "due_soon",
    courseId: COURSE_ID.workplaceSafety,
    courseTitle: courseById(COURSE_ID.workplaceSafety).title,
    dueDate: "2026-10-30",
    createdAt: "2026-10-02T07:00:00.000Z",
    readAt: null,
    link: `/courses/${COURSE_ID.workplaceSafety}`,
  },
  {
    id: "n_3",
    type: "certificate_ready",
    courseId: COURSE_ID.aiAtWork,
    courseTitle: courseById(COURSE_ID.aiAtWork).title,
    dueDate: null,
    createdAt: "2026-10-02T13:45:00.000Z",
    readAt: "2026-10-02T14:10:00.000Z",
    link: `/courses/${COURSE_ID.aiAtWork}/complete`,
  },
];
export const notifications = { unreadCount: 2, items } satisfies NotificationsResponse;
/** "You are all caught up" state — nothing in the last 30 days. */
export const notificationsEmpty = { unreadCount: 0, items: [] } satisfies NotificationsResponse;
