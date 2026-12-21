// SETTINGS & BILLING — company profile, data & privacy, plan, invoices.
// Screens: /admin/settings (Company), /admin/settings/privacy (Data & privacy), /admin/settings/billing
//
// PROPOSED: GET/PATCH /company · GET/PATCH /company/privacy · GET /company/ai-drafts-log ·
//           POST /company/logo (png/svg ≤ 1 MB) · GET /billing · POST /billing/seat-request ·
//           GET /invoices/:id/pdf
//
// Role rules: learners get a 404 for /admin/settings; managers see it read-only; only OWNERS see billing
// (other admins get a 404). Billing v1 is invoice + bank transfer — no card payment, status is set by us.
//
// Derived in the UI, NOT sent: "48 of 50 seats used" meter %, "Seats nearly full" at ≥ 90%,
// "€ 1,188 / year" formatting, "Requested 2 Oct · waiting".
// Design mismatch: billing shows "38 of 50 seats"; the people data (48) says 48 — see PLAN.md §11.6.
import type {
  AiDraftLogEntry,
  AiGuardrailLogEntry,
  Addon,
  BillingResponse,
  CompanySettings,
  Invoice,
  PrivacySettings,
  SeatRequest,
  SeatRequestResponse,
} from "@/types/proposed";
import { COURSE_ID, JULIA, ORG, courseById } from "./base";

export const companySettings = {
  name: ORG.name,
  logoUrl: ORG.logoUrl,
  defaultLanguage: ORG.defaultLanguage,
  timeZone: ORG.timeZone,
  contactEmail: ORG.contactEmail,
  certificateSigner: { name: JULIA.name, title: "Head of People" },
  defaults: { remindersOn: true, quizPassMarkPct: 80 },
} satisfies CompanySettings;

/** Logo > 1 MB → 413 { code: "logo_too_large" }; the file is not uploaded and the UI shows the inline message. */

export const privacySettings = {
  hosting: {
    region: "Germany",
    processors: [
      { name: "Schultask hosting", purpose: "Application and database", region: "Germany" },
      { name: "Email delivery", purpose: "Assignment and reminder emails", region: "EU" },
    ],
  },
  // Test mode uses a development AI service; before launch this switches to an EU-hosted one (PLAN.md §13).
  aiProvider: { name: "Development AI service", mode: "test" },
  retentionMonths: 24, // learner results are anonymised after this
  ai: { draftingEnabled: true, uploadedDocumentsAllowed: true, webSearchEnabled: false, webSearchAvailable: true, guardrails: { personalData: true, injection: true, unknownLinks: true, maxSearches: 3, maxPageReads: 2, blockedTerms: [], blockedDomains: [] } },
  imageSearch: { enabled: false, available: true },
  leaderboard: { enabled: true, policy: "opt_in" },
  publicCertificateVerification: true,
  namedResultsForManagers: false,
} satisfies PrivacySettings;

// ── GET /company/ai-drafts-log — which content AI drafted; no document contents ──
export const aiDraftLog = [
  { id: "log_1", courseId: COURSE_ID.remoteWork, courseTitle: courseById(COURSE_ID.remoteWork).title, createdAt: "2026-10-02T15:40:00.000Z", createdBy: JULIA.name, usedUploadedDocument: true },
  { id: "log_2", courseId: COURSE_ID.aiAtWork, courseTitle: courseById(COURSE_ID.aiAtWork).title, createdAt: "2026-09-01T09:10:00.000Z", createdBy: JULIA.name, usedUploadedDocument: false },
] satisfies AiDraftLogEntry[];

// ── GET /billing (owner only) ──
const addons = [
  { id: "addon_safe_ai", courseId: COURSE_ID.safeAi, courseTitle: "Safe use of AI tools", status: "requested", requestedAt: "2026-10-02T09:15:00.000Z", activatedAt: null },
  { id: "addon_customer_data", courseId: COURSE_ID.customerData, courseTitle: "Customer data handling", status: "active", requestedAt: "2026-08-20T10:00:00.000Z", activatedAt: "2026-08-21T08:00:00.000Z" },
] satisfies Addon[];

const invoices = [
  { id: "SCH-2026-0142", issuedOn: "2026-01-01", amountCents: 118800, currency: "EUR", status: "paid", daysOverdue: null, pdfUrl: "https://api.schultask.eu/invoices/SCH-2026-0142/pdf" },
  { id: "SCH-2025-0097", issuedOn: "2025-01-01", amountCents: 97200, currency: "EUR", status: "paid", daysOverdue: null, pdfUrl: "https://api.schultask.eu/invoices/SCH-2025-0097/pdf" },
] satisfies Invoice[];

export const billing = {
  plan: {
    name: "Team",
    seats: ORG.seats,
    seatsUsed: ORG.seatsUsed, // 48 of 50 = 96% → "Seats nearly full" notice on People and here
    billing: "yearly",
    renewsOn: "2027-01-01",
    priceCents: 118800,
    currency: "EUR",
  },
  addons,
  invoices,
} satisfies BillingResponse;

/** Payment-overdue state: banner on the admin dashboard; learners are never locked out. */
export const billingPaymentOverdue = {
  ...billing,
  invoices: [{ ...invoices[0], status: "overdue", daysOverdue: 14 }, invoices[1]],
} satisfies BillingResponse;

// ── POST /billing/seat-request → 202 (we confirm by email within 1 working day) ──
export const seatRequest = { seats: 10, note: "Hiring in Q1" } satisfies SeatRequest;
export const seatRequestResponse = { status: "requested", confirmationWithin: "1_working_day" } satisfies SeatRequestResponse;

// GET /company/ai-guardrail-log: what the AI chat guardrails blocked, newest first. Blocked text is masked.
export const aiGuardrailLog = [
  { id: "g1", createdAt: "2026-12-21T10:07:00Z", user: "Mara Schmidt", tool: "web_search", rule: "email", detail: "news about [email]" },
  { id: "g2", createdAt: "2026-12-21T09:40:00Z", user: "Jonas Weber", tool: "reply", rule: "unknown_link_removed", detail: "1 link" },
] satisfies AiGuardrailLogEntry[];
