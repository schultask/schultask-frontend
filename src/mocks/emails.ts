// EMAILS — the data each transactional email template is rendered from (not the HTML).
// Screens: Email · Assignment, Reminder 7 days before, Overdue, Certificate ready
//
// No endpoint: these are rendered by the backend queue worker. The payload is the contract between
// the scheduler and the template, and the frontend uses it for an admin "preview email" if built.
//
// Rules from the specs:
//  - Language follows user.language, company default otherwise. Bulk assignments are batched per person.
//  - Reminder: 7 days before, and 1 day before if still not started. Never on weekends.
//  - Overdue: once on day 1, then weekly, max 4; learner only (admins see overdue in Analytics).
//  - Footer states why the mail was sent; no tracking pixels.
import type { EmailPayload } from "@/types/proposed";
import { ANNA, COURSE_ID, JULIA, ORG, cardById, courseById } from "./base";

const course = {
  id: COURSE_ID.dsgvo,
  title: courseById(COURSE_ID.dsgvo).title,
  moduleCount: cardById(COURSE_ID.dsgvo).moduleCount,
  durationMinutes: cardById(COURSE_ID.dsgvo).durationMinutes,
  languages: cardById(COURSE_ID.dsgvo).languages,
};
// `to.language` follows Me.language (profile.ts: "de"), so the template renders in German.
const base = {
  to: { name: ANNA.name, email: ANNA.email, language: "de" as const },
  company: { name: ORG.name, logoUrl: ORG.logoUrl, contactEmail: ORG.contactEmail },
  course,
  dueDate: "2026-10-15",
  ctaUrl: `https://app.schultask.eu/courses/${COURSE_ID.dsgvo}`,
};

export const emailAssignment = {
  ...base,
  kind: "assignment",
  inviter: { name: JULIA.name },
  progressPct: null,
  minutesLeft: null,
  nextLesson: null,
  quizScorePct: null,
  certificateId: null,
  verifyUrl: null,
} satisfies EmailPayload;

export const emailReminder7d = {
  ...base,
  kind: "reminder_7d",
  inviter: null,
  progressPct: 40,
  minutesLeft: 22,
  nextLesson: { title: "Lawful reasons for processing", durationMinutes: 8 },
  quizScorePct: null,
  certificateId: null,
  verifyUrl: null,
} satisfies EmailPayload;

export const emailOverdue = {
  ...base,
  kind: "overdue",
  inviter: null,
  progressPct: 40,
  minutesLeft: 22,
  nextLesson: { title: "Lawful reasons for processing", durationMinutes: 8 },
  quizScorePct: null,
  certificateId: null,
  verifyUrl: null,
} satisfies EmailPayload;

export const emailCertificateReady = {
  ...base,
  kind: "certificate_ready",
  inviter: null,
  progressPct: 100,
  minutesLeft: 0,
  nextLesson: null,
  quizScorePct: 80,
  certificateId: "SCH-2026-04817",
  verifyUrl: "https://schultask.de/verify/SCH-2026-04817",
} satisfies EmailPayload;
