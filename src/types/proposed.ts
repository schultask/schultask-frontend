// PROPOSED API CONTRACT — types for endpoints/fields that the Figma "Screens" page
// needs but the backend does not provide yet. Nothing here is implemented.
//
// Rules this file follows (so the mocks in src/mocks/ stay honest):
//  - Payloads carry RAW data only: ISO dates, numbers, enums, ids. Labels such as
//    "12 days left", "Level 4", "40% complete", "Due 15 Oct" are computed in the frontend.
//  - Where an endpoint already exists, the type EXTENDS the real type from ./shared
//    instead of redefining it, so a later backend change breaks `tsc` here first.
//  - Privacy rules are part of the payload shape (see LeaderboardEntry, PersonRow,
//    ExportReportRequest) — the server decides what a client may see, never the UI.
import type {
  AnalyticsOrgOverview,
  AssignmentTarget,
  Course,
  CourseModule,
  Enrollment,
  EnrollmentStatus,
  EnrollmentWithCourseDetail,
  LessonContentType,
  NeedsAttentionRow,
  QuizQuestion,
  QuizSubmitResult,
  WeeklyActivityPoint,
} from "./shared";

// ───────────────────────────── common ─────────────────────────────

export type Role = "admin" | "manager" | "learner";
export type Language = "de" | "en";
export type IsoDate = string; // "2026-10-15"
export type IsoDateTime = string; // "2026-10-03T08:12:00.000Z"

export type Paginated<T> = { items: T[]; total: number; page: number; pageSize: number };

// Nest's default error body, plus two optional fields the specs rely on.
// `code` is a stable machine-readable reason (the UI switches on it, never on `message`).
export type ApiErrorBody = {
  statusCode: number;
  error: string;
  message: string;
  code?: string;
  attemptsLeft?: number;
  retryAfterSeconds?: number;
};

export type ActionState = "idle" | "loading" | "success" | "error"; // client-only, listed for the specs

// ───────────────────────────── auth ─────────────────────────────
// Existing: POST /auth/login, /auth/refresh, /auth/logout, GET /auth/me (see shared.ts).

export type LoginRequest = { email: string; password: string; keepSignedIn?: boolean }; // keepSignedIn is new
export type MagicLinkRequest = { email: string };
// Always the same response, whether or not the address has an account (no account probing).
export type MagicLinkResponse = { sent: true; expiresInMinutes: number; resendAfterSeconds: number };
export type ForgotPasswordRequest = { email: string };
export type ForgotPasswordResponse = { sent: true; resendAfterSeconds: number };
// GET /auth/reset/:token — needed so the page can show the "link expired" state before the form.
export type ResetTokenStatus = { valid: true; expiresAt: IsoDateTime };
export type ResetPasswordRequest = { token: string; password: string };
// POST /auth/password-check — live strength check (length + breached-password list, no composition rules).
export type PasswordCheckRequest = { password: string };
export type PasswordCheckResponse = { ok: boolean; reason: "too_short" | "too_common" | "breached" | null };

export type InvitePreview = {
  company: { name: string; logoUrl: string | null };
  inviter: { name: string };
  email: string;
  role: Role;
  expiresAt: IsoDateTime;
};
export type AcceptInviteRequest = { name: string; password: string; acceptedPrivacyNotice: true };
// POST /invites/:token/accept → AuthTokens (existing type).

// ───────────────────────────── me / profile ─────────────────────────────

export type NotificationPrefs = { assignmentEmails: boolean; reminders: boolean; weeklySummary: boolean };

// GET /me — a superset of AuthUser. Used by the shell (company logo, name) and /profile.
export type Me = {
  id: string;
  orgId: string;
  name: string;
  email: string;
  role: Role;
  language: Language;
  team: { id: string; name: string } | null;
  org: { id: string; name: string; logoUrl: string | null };
  leaderboardOptIn: boolean;
  notifications: NotificationPrefs;
};
export type UpdateMeRequest = Partial<Pick<Me, "name" | "language" | "leaderboardOptIn" | "notifications">>;
export type DataExportResponse = { status: "requested"; emailedWithinMinutes: number; linkValidDays: number };
export type DeleteMeRequest = { confirmEmail: string }; // DELETE /me → 204; soft delete, purge after purgeAfterDays
export type DeleteMeSchedule = { purgeAfterDays: number }; // returned in the 200 variant if the UI needs it

// ───────────────────────────── learner: home ─────────────────────────────

export type LessonKind = "video" | "reading" | "quiz";
export type LessonStatus = "completed" | "in_progress" | "not_started" | "locked";
export type CourseCategory = "data_protection" | "security" | "safety" | "ai_at_work" | "hr_and_law";
export type Difficulty = "beginner" | "intermediate" | "advanced";

// Fields every course listing needs on top of the stored Course row. Derived server-side
// from modules/lessons so the client never has to fetch a whole course to show a card.
export type CourseCardFields = {
  category: CourseCategory;
  difficulty: Difficulty;
  moduleCount: number;
  lessonCount: number;
  durationMinutes: number;
  languages: Language[];
};
export type CourseWithCard = Course & CourseCardFields;
// Minimal course reference for "up next" / "recommended" lists — works for catalog courses the org does not own.
export type CourseSummary = Pick<Course, "id" | "title" | "description"> & CourseCardFields;

export type NextLesson = {
  id: string;
  title: string;
  kind: LessonKind;
  durationMinutes: number;
  moduleIndex: number; // 1-based
  lessonIndex: number; // 1-based across the course
};
export type ModuleProgress = { id: string; title: string; lessonCount: number; completedLessonCount: number };

// GET /enrollments/me — EXISTING route, existing Enrollment fields kept; the rest is new.
export type EnrollmentSummary = Omit<Enrollment, "course"> & {
  course: CourseWithCard;
  dueDate: IsoDate | null; // from the Assignment that created the enrollment
  assignedBy: { id: string; name: string } | null;
  completedLessonCount: number;
  nextLesson: NextLesson | null;
  modules: ModuleProgress[];
  certificateId: string | null;
  // My learning (Figma 103:635): Required rows come before Optional ones; a certificate past this date reads "Renew".
  required: boolean; // false = the learner chose it; true = somebody assigned it
  certificateValidUntil: IsoDate | null;
  lockedReason?: string | null; // set while a prerequisite course is not finished, e.g. "Finish Data protection basics first"
};

// GET /assignments/me — EXISTING route; shape unchanged (AssignmentTarget[]). Re-exported for the mocks.
export type MyAssignments = AssignmentTarget[];

// GET /me/gamification — no backing schema yet. Raw inputs only: level, rank and
// points-to-next-level are derived in src/lib/gamification-levels.ts.
export type MyGamification = {
  points: number;
  weeklyGoalDays: number;
  streakDays: number;
};
// GET /analytics/me/weekly-activity — EXISTING, WeeklyActivityPoint[] (re-exported for the mocks).
export type MyWeeklyActivity = WeeklyActivityPoint[];

// ───────────────────────────── learner: course player ─────────────────────────────

// Quiz facts the knowledge-check header shows ("Quiz · 5 questions", "Pass mark 80%", "Attempt 1 of 3", "Not timed").
export type QuizInfo = { questionCount: number; passMarkPct: number; attempt: number; maxAttempts: number; /** True when the learner has no attempts left. */ exhausted?: boolean; timed: boolean };
export type LessonMeta = {
  kind: LessonKind;
  durationMinutes: number;
  status: LessonStatus;
  required: boolean;
  tags: string[]; // authored labels such as "GDPR Art. 6"
  quiz: QuizInfo | null;
};

// `contentJson` of a "text" block. Old blocks only have `body` (HTML). The reading design adds variants:
// numbered cards, a callout, an example and a "check yourself" card whose answer is revealed on click
// (not graded, so the answer is part of the content). `heading` feeds the "On this page" list.
export type TextBlockJson = {
  body?: string;
  heading?: string;
  variant?: "paragraph" | "cards" | "callout" | "example" | "self_check" | "statement" | "quote" | "steps" | "continue";
  items?: { title: string; body: string }[]; // cards and steps
  label?: string; // callout, and who said it for a quote
  title?: string; // example
  prompt?: string; // self_check
  answer?: string; // self_check
};
// Video block `contentJson` (alongside contentUrl / contentKey).
export type VideoBlockJson = {
  title?: string;
  durationSeconds?: number;
  hasCaptions?: boolean;
  chapters?: { atSeconds: number; title: string }[];
  transcript?: { atSeconds: number; text: string }[];
};
// GET/PUT /enrollments/:id/lessons/:lessonId/note
export type LessonNote = { body: string; updatedAt: IsoDateTime | null };

// GET /enrollments/:id/course — EXISTING route (quiz answers already stripped server-side).
// The extra fields make the course-details page and the player's side panel renderable.
export type LearnerCourseView = EnrollmentWithCourseDetail & {
  dueDate: IsoDate | null;
  assignedBy: { id: string; name: string } | null;
  author: { id: string; name: string };
  category: CourseCategory;
  difficulty: Difficulty;
  languages: Language[];
  topicTags: string[]; // authored tags shown in the course hero, e.g. "Compliance"
  learningOutcomes: string[];
  lessonMeta: Record<string, LessonMeta>; // keyed by lessonId
  acknowledgedBlockIds?: string[]; // acknowledgement blocks the learner already confirmed
  currentLessonId: string | null;
  // The UI words the requirement ("Finish all 5 lessons…") from these numbers.
  certificate: { available: boolean; requiredLessonCount: number; finalQuizPassMarkPct: number | null };
};
export type LearnerModule = CourseModule;

// POST /enrollments/:id/lessons/:lessonId/blocks/:blockId/quiz-submit — EXISTING, returns QuizSubmitResult.
// The result page needs more; these are the proposed additions (same route, extra fields).
// PROPOSED additions to the stored quiz question (LessonBlock.contentJson for type "quiz"):
// `explanation` powers per-answer feedback and the result page; `topic` powers "Result by topic".
// Both are authoring fields; the learner view only receives them after answering.
export type AuthoredQuizQuestion = QuizQuestion & { explanation?: string; topic?: string };
export type QuizTopicScore = { topic: string; correctCount: number; totalCount: number };
export type QuizReviewItem = {
  questionId: string;
  prompt: string;
  yourAnswerText: string[];
  correctAnswerText: string[];
  explanation: string;
};
export type QuizSubmitResultDetail = QuizSubmitResult & {
  passMarkPct: number;
  attemptNumber: number;
  outcome?: string | null; // personality questions: the result the answers point to
  byTopic: QuizTopicScore[];
  toReview: QuizReviewItem[];
};
// Per-question feedback shown right after answering inside a knowledge check.
// POST /enrollments/:id/lessons/:lessonId/blocks/:blockId/quiz-answer { questionId, answer } → QuizAnswerFeedback
export type QuizAnswerFeedback = { questionId: string; correct: boolean; correctOptionIds: string[]; correctAnswerText?: string[]; regions?: { x: number; y: number; w: number; h: number }[]; explanation: string };

// ───────────────────────────── certificates ─────────────────────────────

export type CertificateStatus = "valid" | "expired" | "revoked";
// GET /certificates/:id (owner/admin) and the source of the PDF. PDF: GET /certificates/:id/pdf.
export type Certificate = {
  id: string; // "SCH-2026-04817" — running number per year
  userId: string;
  holderName: string;
  courseId: string;
  courseTitle: string;
  courseVersion: number;
  moduleCount: number;
  durationMinutes: number;
  quizScorePct: number | null;
  completedAt: IsoDate;
  validUntil: IsoDate | null;
  issuedBy: { companyName: string; signerName: string; signerTitle: string; logoUrl: string | null };
  verifyUrl: string;
  status: CertificateStatus;
};
// GET /verify/:id — PUBLIC, no auth. Returns only what is on the certificate itself.
export type PublicVerification = {
  id: string;
  status: CertificateStatus;
  holderName: string | null; // null → "Name removed" (account deleted)
  courseTitle: string;
  issuedByCompany: string;
  completedAt: IsoDate;
  validUntil: IsoDate | null;
  quizScorePct: number | null;
  revokedReason: string | null;
};
export type CourseCompleteView = {
  enrollmentId: string;
  courseId: string;
  courseTitle: string;
  finalQuiz: QuizSubmitResult & { passMarkPct: number };
  lessonsCompleted: number;
  lessonCount: number;
  timeSpentMinutes: number;
  streakDays: number;
  certificate: Certificate;
  skills: string[];
  scoreByModule: { moduleId: string; title: string; scorePct: number }[];
  upNext: { reason: "assigned" | "recommended" | "new_in_catalog"; dueDate: IsoDate | null; course: CourseSummary }[];
};
export type ShareCertificateRequest = { managerEmail: string };

// ───────────────────────────── leaderboard (privacy enforced server-side) ─────────────────────────────

export type LeaderboardPolicy = "full_names" | "initials_only" | "opt_in"; // company setting
// The server NEVER sends another person's full name unless the policy or their own opt-in allows it,
// and never sends their userId. `displayName` is already the final string to render.
export type LeaderboardEntry = {
  entryId: string; // opaque, not a user id
  rank: number;
  displayName: string; // "M.S." or "Anna Schneider"
  initials: string;
  points: number;
  isCurrentUser: boolean;
};
export type LeaderboardResponse = {
  policy: LeaderboardPolicy;
  scope: "company";
  me: { rank: number; points: number; showMyName: boolean };
  entries: LeaderboardEntry[];
};

// ───────────────────────────── notifications ─────────────────────────────

export type NotificationType = "assigned" | "due_soon" | "overdue" | "certificate_ready" | "course_published";
export type AppNotification = {
  id: string;
  type: NotificationType;
  courseId: string | null;
  courseTitle: string | null;
  dueDate: IsoDate | null;
  createdAt: IsoDateTime;
  readAt: IsoDateTime | null;
  link: string;
};
export type NotificationsResponse = { unreadCount: number; items: AppNotification[] }; // last 10, last 30 days

// ───────────────────────────── admin: dashboard ─────────────────────────────

export type PeriodDelta = { activeLearnersPct: number; completionRatePts: number; newOverdue: number; newPublishedCourses: number };
export type ActivityEventType = "course_completed" | "learners_assigned" | "ai_draft_ready" | "learner_overdue";
export type RecentActivityItem = {
  id: string;
  type: ActivityEventType;
  at: IsoDateTime;
  actorName: string | null; // abbreviated by the server ("Jonas W.")
  courseTitle: string | null;
  count: number | null;
  daysOverdue: number | null;
};
// GET /analytics/admin-summary
export type AdminSummary = {
  company: { name: string; learnerCount: number };
  quarter: { label: string; assigned: number; completed: number; inProgress: number; overdue: number };
  completionRate: number;
  overdueAssignments: number;
  publishedCourses: number;
  aiDraftsWaiting: number;
  delta: PeriodDelta;
  recentActivity: RecentActivityItem[];
  onboarding: OnboardingState | null; // null once finished
};
export type OnboardingStep = "add_team" | "pick_course" | "assign";
export type OnboardingState = {
  skipped: boolean;
  steps: { step: OnboardingStep; done: boolean; result: string | null }[];
  invites: { sent: number; accepted: number; pending: number };
  licensedCourseId: string | null;
};
export type SendRemindersRequest =
  | { scope: "all_overdue" }
  | { scope: "people"; userIds: string[]; courseId?: string };
export type SendRemindersResponse = { sent: number };

// ───────────────────────────── admin: analytics ─────────────────────────────

export type AnalyticsQuery = { days: 7 | 30 | 90 | 365; teamId?: string; courseId?: string };
export type AnalyticsCourseRow = AnalyticsOrgOverview["courseCompletion"][number] & {
  status: Course["status"];
};
// GET /analytics/org-overview — EXISTING route and fields; the rest are proposed additions.
export type AnalyticsOverview = Omit<AnalyticsOrgOverview, "courseCompletion"> & {
  period: { from: IsoDate; to: IsoDate; days: number };
  previous: { activeLearners: number; completionRate: number; coursesInProgress: number; avgProgressPct: number };
  avgProgressPct: number;
  funnel: { assigned: number; started: number; halfway: number; completed: number };
  teams: { teamId: string; name: string; learnerCount: number; completionRate: number }[];
  courseCompletion: AnalyticsCourseRow[];
  hasData: boolean;
};
export type AnalyticsNeedsAttention = NeedsAttentionRow[]; // GET /analytics/needs-attention — EXISTING

export type ReportType = "completion_by_person" | "completion_by_course" | "certificate_register" | "acknowledgements";
export type ExportReportRequest = {
  type: ReportType;
  period: "last_30_days" | "last_90_days" | "last_12_months" | "all_time";
  format: "csv" | "xlsx";
  pseudonymise: boolean; // default true; false only for the audit role, and the choice is logged
  teamId?: string;
  courseId?: string;
};
export type ExportReportResponse =
  | { status: "ready"; fileName: string; sizeBytes: number; downloadUrl: string; expiresAt: IsoDateTime }
  | { status: "emailed"; reason: "over_10000_rows" }
  | { status: "empty" };

// ───────────────────────────── admin: people, teams, assignments ─────────────────────────────

export type Team = { id: string; name: string; memberCount: number };
// PRIVACY: a person row carries progress totals only — never quiz answers or per-question results.
export type PersonRow = {
  id: string;
  name: string;
  email: string;
  role: Role;
  team: { id: string; name: string } | null;
  assignedCount: number;
  avgProgressPct: number | null; // null when nothing is assigned
  lastActiveAt: IsoDateTime | null;
  status: "active" | "invited" | "deactivated";
};
export type PeopleQuery = { q?: string; teamId?: string; role?: Role; page?: number };
export type PeopleResponse = Paginated<PersonRow> & { teamsTotal: number };
export type InviteRequest = { invites: { email: string; name?: string; role: Exclude<Role, "admin">; teamId?: string }[] };
export type InviteResponse = { sent: number; skipped: { email: string; reason: "already_member" | "seat_limit" }[] };

export type AssignmentTargetSummary = { kind: "team" | "everyone" | "people"; label: string; memberCount: number };
export type AssignmentStatus = "on_track" | "overdue" | "completed" | "no_due_date";
// GET /assignments — EXISTING route returns raw Assignment + targets; this is the proposed list view.
export type AssignmentRow = {
  id: string;
  courseId: string;
  courseTitle: string;
  target: AssignmentTargetSummary;
  dueDate: IsoDate | null;
  completionPct: number;
  overdueCount: number; // people past the due date and not finished; sums to the dashboard's "overdue" tile
  status: AssignmentStatus;
  createdAt: IsoDateTime;
};
export type AssignmentsResponse = Paginated<AssignmentRow>;
// POST /assignments — EXISTING body is { courseId, dueDate?, userIds }. Proposed: accept teams and a reminder flag.
export type CreateAssignmentRequestV2 = {
  courseId: string;
  dueDate?: IsoDate;
  userIds?: string[];
  teamIds?: string[];
  remindDaysBefore?: number | null;
};

// ───────────────────────────── admin: catalog ─────────────────────────────

export type LicenseState = "licensed" | "available" | "premium" | "requested" | "unavailable";
// List item. Platform-owned: orgId is null (Phase 15 makes Course.orgId nullable).
export type CatalogCourse = Omit<CourseWithCard, "orgId"> & {
  orgId: null;
  summary: string;
  topics: string[];
  tier: "included" | "premium";
  license: { state: LicenseState; requestedAt: IsoDateTime | null; unavailableReason: string | null };
  assignedThisQuarter: number;
};
// GET /catalog/:id — what the "Preview course" drawer and the featured card need; not sent in the list.
export type CatalogCourseDetail = CatalogCourse & {
  outcomes: string[];
  modules: { title: string; summary: string; durationMinutes: number }[];
};
export type CatalogQuery = { q?: string; category?: CourseCategory; language?: Language; maxMinutes?: number };
export type CatalogResponse = {
  licensedCount: number;
  totalCount: number; // all courses matching the filters; `items` is one page of them
  featured: CatalogCourseDetail | null; // "Most assigned this quarter"
  items: CatalogCourse[];
  availableLanguages: Language[];
};
export type AddLicenseRequest = { courseId: string }; // POST /licenses → { courseId, state: "licensed" }
export type AddonRequest = { courseId: string; note?: string }; // POST /addons/request
export type AddonStatus = "requested" | "active";
export type Addon = { id: string; courseId: string; courseTitle: string; status: AddonStatus; requestedAt: IsoDateTime; activatedAt: IsoDateTime | null };

// ───────────────────────────── admin: Course Studio (AI) ─────────────────────────────

export type StudioTone = "friendly" | "formal" | "neutral";
// POST /courses/ai-draft — NOTE: the existing route is POST /ai/generate-outline { courseId, description, sections }.
// Whether to keep it or add this one is an open question in PLAN.md §11.
export type AiDraftRequest = {
  brief: string;
  audience: string;
  moduleCount: number;
  language: Language;
  tone: StudioTone;
  attachmentIds: string[]; // from the existing MinIO upload pattern; ≤ 20 MB each, PDF/DOCX/TXT
  reviewOutline?: boolean; // stop after the outline, so the author approves it before any lesson is written
};
export type AiDraftStart = { jobId: string; courseId: string };
// POST /ai/attachments (multipart, ≤ 20 MB, PDF/DOCX/TXT) → { id } to send in AiDraftRequest.attachmentIds. POST /ai/jobs/:id/cancel → 204.
export type AiAttachment = { id: string };
export type AiStageKey = "reading_brief" | "outlining" | "writing_lessons" | "creating_quiz" | "checking";
export type AiStageState = "waiting" | "active" | "done";
export type AiLessonState = "queued" | "writing" | "ready" | "failed";
// GET /ai/jobs/:id — EXISTING returns { status, courseId, error }. Proposed extension: progress + live outline.
export type AiJobProgress = {
  status: "waiting" | "active" | "completed" | "failed";
  courseId: string | null;
  error: string | null;
  progressPct: number;
  etaSeconds: number | null;
  stages: { key: AiStageKey; state: AiStageState; detail: string | null }[];
  outline: {
    moduleId: string | null;
    title: string;
    state: AiLessonState;
    lessons: { lessonId: string | null; title: string; state: AiLessonState }[];
  }[];
};
export type StudioDraftCard = {
  courseId: string;
  title: string;
  state: "review_needed" | "editing" | "generating";
  reviewedPct: number | null;
  generating: { writtenLessons: number; totalLessons: number } | null;
  jobId: string | null; // the running AI job, so "View" can reopen the progress screen
  updatedAt: IsoDateTime;
};
export type StudioTemplate = { id: string; title: string; moduleCount: number; durationMinutes: number };
export type StudioHome = {
  quickPrompts: string[];
  templates: StudioTemplate[];
  drafts: StudioDraftCard[];
};
export type QualityCheck = { id: string; severity: "ok" | "warning" | "blocker"; message: string; lessonId: string | null };
export type StudioReview = {
  courseId: string;
  title: string;
  status: Course["status"];
  version: number;
  aiGenerated: boolean;
  outlineApproval?: boolean; // the outline waits for the author, and no lesson is written yet
  reviewedLessonCount: number;
  lessonCount: number;
  modules: CourseModule[]; // existing nested shape, quiz answers INCLUDED (admin view)
  lessonMeta: Record<string, { kind: LessonKind; durationMinutes: number; aiWritten: boolean; reviewed: boolean }>;
  checks: QualityCheck[];
};
export type LessonSuggestionAction = "shorten" | "add_example" | "simplify" | "translate_de";
// POST /ai/lessons/:id/write answers with the same shape and action "write". It only works on a lesson with no text yet.
export type LessonProposalAction = LessonSuggestionAction | "write";
// POST /ai/lessons/:id/suggest — suggestion is applied only on Accept (PATCH /lessons/:id).
export type LessonSuggestion = { action: LessonProposalAction; proposedBodyHtml: string; estimatedMinutes: number };
export type PublishChecks = {
  canPublish: boolean;
  summary: { moduleCount: number; durationMinutes: number; quizPassMarkPct: number; languages: Language[] };
  checks: QualityCheck[];
  audience: { everyoneCount: number; teams: Team[] };
};
export type PublishRequest = {
  visibility: "everyone" | "teams";
  teamIds?: string[];
  assignNow: boolean;
  dueDate?: IsoDate;
};
export type PublishResponse = { courseId: string; status: "published"; version: number; emailedCount: number };

// ───────────────────────────── admin: settings & billing ─────────────────────────────

export type CompanySettings = {
  name: string;
  logoUrl: string | null;
  defaultLanguage: Language;
  timeZone: string;
  contactEmail: string;
  certificateSigner: { name: string; title: string };
  defaults: { remindersOn: boolean; quizPassMarkPct: number };
};
// What an admin can change about the AI chat's guardrails. The fixed protections are not here.
export type AiGuardrails = {
  personalData: boolean;
  injection: boolean;
  unknownLinks: boolean;
  maxSearches: number;
  maxPageReads: number;
  blockedTerms: string[];
  blockedDomains: string[];
};
export type AiGuardrailLogEntry = { id: string; createdAt: IsoDateTime; user: string; tool: "web_search" | "read_web_page" | "reply"; rule: string; detail: string };
export type PrivacySettings = {
  hosting: { region: string; processors: { name: string; purpose: string; region: string }[] };
  aiProvider: { name: string; mode: "test" | "eu_hosted" };
  retentionMonths: number;
  // webSearchAvailable is false when the server has no search service: the switch then does nothing.
  ai: { draftingEnabled: boolean; uploadedDocumentsAllowed: boolean; webSearchEnabled: boolean; webSearchAvailable: boolean; guardrails: AiGuardrails };
  // available is false when the server has no picture service key: the switch then does nothing.
  imageSearch: { enabled: boolean; available: boolean };
  leaderboard: { enabled: boolean; policy: LeaderboardPolicy };
  publicCertificateVerification: boolean;
  namedResultsForManagers?: boolean; // false (default): managers see totals only, named results are for admins
};
export type AiDraftLogEntry = { id: string; courseId: string; courseTitle: string; createdAt: IsoDateTime; createdBy: string; usedUploadedDocument: boolean };

export type PlanSummary = {
  name: "Team" | "Business";
  seats: number;
  seatsUsed: number; // active learners + admins; invited-but-not-accepted do not count
  billing: "yearly" | "monthly";
  renewsOn: IsoDate;
  priceCents: number;
  currency: "EUR";
};
export type Invoice = {
  id: string;
  issuedOn: IsoDate;
  amountCents: number;
  currency: "EUR";
  status: "paid" | "open" | "overdue";
  daysOverdue: number | null;
  pdfUrl: string;
};
export type BillingResponse = { plan: PlanSummary; addons: Addon[]; invoices: Invoice[] };
export type SeatRequest = { seats: number; note?: string }; // POST /billing/seat-request (no card payment in v1)
export type SeatRequestResponse = { status: "requested"; confirmationWithin: "1_working_day" };

// ───────────────────────────── emails (template data) ─────────────────────────────

export type EmailKind = "assignment" | "reminder_7d" | "reminder_1d" | "overdue" | "certificate_ready";
export type EmailPayload = {
  kind: EmailKind;
  to: { name: string; email: string; language: Language };
  company: { name: string; logoUrl: string | null; contactEmail: string };
  inviter: { name: string } | null;
  course: { id: string; title: string; moduleCount: number; durationMinutes: number; languages: Language[] };
  dueDate: IsoDate | null;
  progressPct: number | null;
  minutesLeft: number | null;
  nextLesson: { title: string; durationMinutes: number } | null;
  quizScorePct: number | null;
  ctaUrl: string; // deep link /courses/[id]; signed-out users sign in first, then land here
  certificateId: string | null;
  verifyUrl: string | null;
};

// ───────────────────────────── system pages ─────────────────────────────

export type SystemErrorPayload = { statusCode: 404 | 500; errorId: string | null }; // never a stack trace

export type { EnrollmentStatus, LessonContentType };

// GET /courses/:id/enrollments (manager/admin). `quizzes` lists only quizzes with an attempt limit; `limit`
// already includes any attempts a manager granted. POST .../enrollments/:enrollmentId/quiz-attempt-grants
// takes { blockId, extraAttempts (1-10), reason? }.
export type CourseEnrollmentRow = {
  id: string;
  user: { id: string; name: string; email: string };
  quizzes: { blockId: string; lessonTitle: string; used: number; limit: number }[];
};
