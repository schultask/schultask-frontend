// CERTIFICATES & COURSE COMPLETION — proof of training.
// Screens: /courses/[id]/complete, Certificate (A4 landscape PDF), /verify/[id] (PUBLIC), Course complete (player v2)
//
// PROPOSED: GET /courses/:id/complete?enrollmentId (or /enrollments/:id/complete) · GET /certificates/:id ·
//           GET /certificates/:id/pdf · POST /certificates/:id/share · GET /verify/:id (no auth)
// Needs: a `Certificate` table, a Course.version pointer (PLAN.md §13), a per-year running number.
//
// SCENARIO FIXTURE: this is Anna's state AFTER she finishes "Data protection basics (DSGVO)" — dates are
// later than base.ts NOW on purpose. Quiz score is 80% (4 of 5), the score her knowledge-check result
// in learner.ts produces; the design's 92% is not reachable with a 5-question quiz.
//
// PRIVACY: GET /verify/:id is public and returns only what is printed on the certificate. No userId,
// no email, no company-internal ids. After account deletion `holderName` is null ("Name removed")
// but the certificate stays verifiable. Company setting `publicCertificateVerification` can switch the
// public page off (then the link only works for signed-in colleagues).
import type {
  Certificate,
  CourseCompleteView,
  PublicVerification,
  ShareCertificateRequest,
} from "@/types/proposed";
import { ANNA, COURSE_ID, JULIA, ORG, courseById, courseSummary } from "./base";
import { ENROLLMENT_ID } from "./learner";

const dsgvo = courseById(COURSE_ID.dsgvo);

// ── GET /certificates/:id ──
export const certificateAnna = {
  id: "SCH-2026-04817",
  userId: ANNA.id,
  holderName: ANNA.name,
  courseId: dsgvo.id,
  courseTitle: dsgvo.title,
  courseVersion: 1,
  moduleCount: 3,
  durationMinutes: 38,
  quizScorePct: 80,
  completedAt: "2026-10-04",
  validUntil: "2027-10-04",
  issuedBy: {
    companyName: ORG.name,
    signerName: JULIA.name,
    signerTitle: "Head of People",
    logoUrl: ORG.logoUrl,
  },
  verifyUrl: "https://schultask.de/verify/SCH-2026-04817",
  status: "valid",
} satisfies Certificate;

// ── GET /enrollments/:id/complete — only reachable once progress is 100% AND the final quiz is passed ──
export const courseComplete = {
  enrollmentId: ENROLLMENT_ID.dsgvo,
  courseId: dsgvo.id,
  courseTitle: dsgvo.title,
  finalQuiz: { scorePct: 80, correctCount: 4, totalCount: 5, passed: true, passMarkPct: 80 },
  lessonsCompleted: 5,
  lessonCount: 5,
  timeSpentMinutes: 38,
  streakDays: 4,
  certificate: certificateAnna,
  skills: ["Protecting personal data and privacy"], // mapped to DigComp 4.2
  scoreByModule: [
    { moduleId: "mod_dsgvo_lawful", title: "Lawful reasons", scorePct: 100 },
    { moduleId: "mod_dsgvo_practice", title: "In practice", scorePct: 80 },
  ],
  upNext: [
    { reason: "assigned", dueDate: "2026-10-30", course: courseSummary(COURSE_ID.workplaceSafety) },
    { reason: "recommended", dueDate: null, course: courseSummary(COURSE_ID.infoSec) },
    { reason: "new_in_catalog", dueDate: null, course: courseSummary(COURSE_ID.safeAi) },
  ],
} satisfies CourseCompleteView;

// ── POST /certificates/:id/share → 204 ──
export const shareCertificateRequest = { managerEmail: "julia.hartmann@northwind.de" } satisfies ShareCertificateRequest;
// GET /certificates/:id/pdf → application/pdf (generated once, then stored; no JSON mock).

// ── GET /verify/:id (PUBLIC) ──
export const verifyValid = {
  id: "SCH-2026-04817",
  status: "valid",
  holderName: ANNA.name,
  courseTitle: dsgvo.title,
  issuedByCompany: ORG.name,
  completedAt: "2026-10-04",
  validUntil: "2027-10-04",
  quizScorePct: 80,
  revokedReason: null,
} satisfies PublicVerification;

export const verifyExpired = {
  id: "SCH-2024-00311",
  status: "expired",
  holderName: "Lars Becker",
  courseTitle: "Phishing awareness",
  issuedByCompany: ORG.name,
  completedAt: "2024-10-03",
  validUntil: "2025-10-03",
  quizScorePct: null,
  revokedReason: null,
} satisfies PublicVerification;

export const verifyRevoked = {
  ...verifyValid,
  status: "revoked",
  revokedReason: "Issued in error. Course was not completed.",
} satisfies PublicVerification;

/** Account was deleted: certificate stays verifiable, the name is gone. */
export const verifyNameRemoved = { ...verifyValid, holderName: null } satisfies PublicVerification;

// GET /verify/:id for an unknown id → 404 (same body as any 404; never reveals what exists).
