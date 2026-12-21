// MOCK ADAPTER — answers apiRequest() from the typed fixtures in this folder.
//
// On only when NEXT_PUBLIC_USE_MOCKS=1 (see lib/api.ts). It sits at the same layer as fetch(), so pages,
// auth-context and the 401-refresh logic run unchanged; nothing in a page knows it is talking to a mock.
// Development only (see apiRequest). With NEXT_PUBLIC_USE_MOCKS unset the real backend answers instead;
// these fixtures stay as the design's reference states (empty, error, expired, ...).
//
// Two URL switches, read from the page's own address bar so any state can be opened by link:
//   ?mock=<scenario>   picks an alternate fixture (empty, error, expired, blocked, …) — see each route
//   ?as=admin|learner  signs in as the admin (Julia) or the learner (Anna); remembered for the tab
//   ?mock=slow         every answer takes 4 s, to look at loading states
// A request with no mock registered is sent to the real backend (see apiRequest).
import { ApiError, type ApiErrorDetails } from "@/lib/api";
import * as auth from "./auth";
import * as profile from "./profile";
import * as learner from "./learner";
import * as certs from "./certificates";
import * as board from "./leaderboard";
import * as adminDash from "./admin-dashboard";
import * as analytics from "./analytics";
import * as people from "./people";
import * as catalog from "./catalog";
import * as studio from "./studio";
import * as settings from "./settings";
import { COURSES } from "./base";

type Ctx = { params: Record<string, string>; query: URLSearchParams; body: any; scenario: string | null }; // eslint-disable-line @typescript-eslint/no-explicit-any
type Handler = (ctx: Ctx) => unknown;

let mockCompany = { ...settings.companySettings };
let mockPrivacy = { ...settings.privacySettings };
const jobPolls = new Map<string, number>();
let studioState = structuredClone(studio.studioReview) as typeof studio.studioReview;
const editStudio = (fn: (lesson: NonNullable<(typeof studio.studioReview)["modules"][number]["lessons"]>[number]) => void) =>
  studioState.modules.forEach((m) => m.lessons?.forEach(fn));
// Quiz attempts card on the admin course page: one learner who used all attempts. A grant raises the limit.
const mockQuizLimit = { value: 3 };
const mockLicensed = new Set<string>();
const mockRequested = new Map<string, string>();

const fail = (status: number, message: string, details?: ApiErrorDetails): never => {
  throw new ApiError(status, message, details);
};

// ── tiny environment helpers (safe on the server: they return defaults) ──
function pageParams(): URLSearchParams {
  return typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);
}
export function currentScenario(): string | null {
  return pageParams().get("mock");
}
export function currentMockUser(): "admin" | "learner" {
  if (typeof window === "undefined") return "learner";
  const asParam = pageParams().get("as");
  try {
    if (asParam === "admin" || asParam === "learner") sessionStorage.setItem("schultask:mock-user", asParam);
    return sessionStorage.getItem("schultask:mock-user") === "admin" ? "admin" : "learner";
  } catch {
    return asParam === "admin" ? "admin" : "learner";
  }
}

const COMMON_PASSWORDS = ["password123", "12345678910", "qwertyuiop"];

const ROUTES: [method: string, pattern: string, handler: Handler][] = [
  // ── auth (auth.ts) ──
  ["POST", "/auth/login", ({ scenario }) => {
    if (scenario === "wrong-password") fail(401, auth.loginWrongPassword.message, { code: auth.loginWrongPassword.code, attemptsLeft: auth.loginWrongPassword.attemptsLeft });
    if (scenario === "locked") fail(429, auth.loginLockedOut.message, { code: auth.loginLockedOut.code, retryAfterSeconds: auth.loginLockedOut.retryAfterSeconds });
    return auth.authTokens;
  }],
  ["POST", "/auth/signup", () => auth.authTokens],
  ["POST", "/auth/refresh", () => auth.authTokens],
  ["POST", "/auth/logout", () => undefined],
  ["GET", "/auth/me", () => (currentMockUser() === "admin" ? auth.authMeAdmin : auth.authMeLearner)],
  ["POST", "/auth/magic-link", () => auth.magicLinkSent],
  ["POST", "/auth/forgot", () => auth.forgotPasswordSent],
  ["GET", "/auth/reset/:token", ({ scenario }) => (scenario === "expired" ? fail(410, auth.resetTokenGone.message) : auth.resetTokenValid)],
  ["POST", "/auth/reset", () => auth.authTokens],
  ["POST", "/auth/password-check", ({ body }) => {
    const pw = String(body?.password ?? "");
    if (pw.length < 10) return { ok: false, reason: "too_short" };
    return COMMON_PASSWORDS.includes(pw) ? auth.passwordCheckTooCommon : auth.passwordCheckStrong;
  }],
  ["GET", "/invites/:token", ({ scenario }) => (scenario === "expired" ? fail(410, auth.inviteGone.message) : auth.invitePreview)],
  ["POST", "/invites/:token/accept", () => auth.authTokens],

  // ── profile & notifications (profile.ts) ──
  ["GET", "/me", () => profile.meLearner],
  ["PATCH", "/me", ({ body }) => ({ ...profile.meLearner, ...body })],
  ["POST", "/me/export", () => profile.dataExportRequested],
  ["DELETE", "/me", () => undefined],
  ["GET", "/notifications", ({ scenario }) => (scenario === "empty" ? profile.notificationsEmpty : profile.notifications)],
  ["POST", "/notifications/read-all", () => undefined],
  ["POST", "/notifications/:id/read", () => undefined],

  // ── leaderboard (leaderboard.ts) ──
  ["GET", "/leaderboard", ({ scenario }) => (scenario === "off" ? fail(404, "Not Found") : board.leaderboard)],
  ["GET", "/me/gamification", () => board.myGamification],

  // ── learner (learner.ts, certificates.ts) ──
  ["GET", "/enrollments/me", () => learner.enrollmentsMe],
  [
    "GET",
    "/courses/:courseId/enrollments",
    () => [{ id: "mock-enrollment-1", user: { id: "mock-user-1", name: "Anna Weber", email: "anna@example.test" }, quizzes: [{ blockId: "mock-block-1", lessonTitle: "Final quiz", used: 3, limit: mockQuizLimit.value }] }],
  ],
  [
    "POST",
    "/courses/:courseId/enrollments/:enrollmentId/quiz-attempt-grants",
    ({ body }) => {
      mockQuizLimit.value += Number(body?.extraAttempts ?? 0);
      return { id: "mock-grant-1", extraAttempts: Number(body?.extraAttempts ?? 0) };
    },
  ],
  ["GET", "/assignments/me", () => learner.assignmentsMe],
  ["GET", "/analytics/me/weekly-activity", () => learner.myWeeklyActivity],
  ["GET", "/enrollments/:id/course", ({ params }) => (params.id === learner.ENROLLMENT_ID.dsgvo ? learner.learnerCourseDsgvo : fail(404, "Not Found"))],
  ["GET", "/enrollments/:id/complete", () => certs.courseComplete],
  ["POST", "/enrollments/:id/lessons/:lessonId/complete", () => learner.enrollmentsMe[0]],
  ["POST", "/enrollments/:id/lessons/:lessonId/blocks/:blockId/quiz-submit", ({ scenario }) => (scenario === "quiz-failed" ? learner.quizResultFailed : learner.quizResultPassed)],
  ["POST", "/enrollments/:id/lessons/:lessonId/blocks/:blockId/quiz-answer", ({ body }) => learner.quizAnswerFeedback(body?.questionId, body?.answer)],
  ["GET", "/enrollments/:id/lessons/:lessonId/note", ({ params }) => learner.getNote(params.lessonId)],
  ["PUT", "/enrollments/:id/lessons/:lessonId/note", ({ params, body }) => learner.putNote(params.lessonId, String(body?.body ?? ""))],
  ["POST", "/events", () => undefined],
  ["GET", "/certificates/:id", () => certs.certificateAnna],
  ["POST", "/certificates/:id/share", () => undefined],
  ["GET", "/verify/:id", ({ params, scenario }) => {
    if (scenario === "revoked") return certs.verifyRevoked;
    if (scenario === "name-removed") return certs.verifyNameRemoved;
    if (params.id === certs.verifyExpired.id || scenario === "expired") return certs.verifyExpired;
    return params.id === certs.verifyValid.id ? certs.verifyValid : fail(404, "Not Found");
  }],

  // ── admin overview (admin-dashboard.ts, analytics.ts, people.ts) ──
  ["GET", "/analytics/admin-summary", ({ scenario }) => {
    const onboarding = scenario === "onboarding" ? adminDash.onboardingStep2Active : scenario === "step3" ? adminDash.onboardingStep3Active : scenario === "done" ? adminDash.onboardingAllDone : null;
    return { ...adminDash.adminSummary, onboarding };
  }],
  ["GET", "/analytics/needs-attention", () => adminDash.needsAttention],
  ["GET", "/analytics/org-overview", ({ scenario }) => {
    if (scenario === "error") fail(500, analytics.analyticsError.message);
    return scenario === "empty" ? analytics.analyticsOverviewEmpty : analytics.analyticsOverview;
  }],
  ["POST", "/reminders", () => adminDash.remindAllResponse],
  ["POST", "/reports/export", ({ scenario }) => {
    if (scenario === "export-error") fail(500, "Export failed.");
    return scenario === "export-emailed" ? analytics.exportEmailed : scenario === "export-empty" ? analytics.exportEmpty : analytics.exportReady;
  }],
  ["GET", "/company/onboarding", ({ scenario }) =>
    scenario === "step3" ? adminDash.onboardingStep3Active : scenario === "done" ? adminDash.onboardingAllDone : adminDash.onboardingStep2Active],
  ["PATCH", "/company/onboarding", () => undefined],

  ["GET", "/users", ({ query, scenario }) => {
    if (scenario === "empty") return people.peopleNoResults;
    if (query.has("page") || query.has("q")) {
      const q = query.get("q")?.trim().toLowerCase();
      if (!q) return people.people;
      const items = people.people.items.filter((p) => `${p.name} ${p.email}`.toLowerCase().includes(q)); // teamId and role are not filtered here
      return { ...people.people, items, total: items.length };
    }
    return people.usersExisting; // the existing, unpaginated shape
  }],
  ["GET", "/teams", () => people.teams],
  ["GET", "/courses", () => COURSES],
  ["POST", "/invites", () => people.inviteResponse],
  ["GET", "/assignments", () => people.assignments],
  ["POST", "/assignments", () => people.createAssignmentResponse],

  // ── catalog (catalog.ts) ──
  ["GET", "/catalog", ({ query, scenario }) => {
    if (scenario === "empty") return catalog.catalogNoResults;
    // Filters work on the nine fixture courses; adding or requesting one sticks for this page load.
    const q = query.get("q")?.trim().toLowerCase();
    const maxMinutes = Number(query.get("maxMinutes")) || Infinity;
    const items = catalog.catalogItems
      .map((c) => (mockLicensed.has(c.id) ? { ...c, license: { ...c.license, state: "licensed" as const } } : mockRequested.has(c.id) ? { ...c, license: { ...c.license, state: "requested" as const, requestedAt: mockRequested.get(c.id)! } } : c))
      .filter((c) => (!q || `${c.title} ${c.description} ${c.topics.join(" ")}`.toLowerCase().includes(q)) && (!query.get("category") || c.category === query.get("category")) && (!query.get("language") || c.languages.includes(query.get("language") as "de" | "en")) && c.durationMinutes <= maxMinutes);
    const filtered = Boolean(q || query.get("category") || query.get("language") || query.get("maxMinutes"));
    return { ...catalog.catalog, items, totalCount: items.length, featured: filtered ? null : catalog.catalogFeatured, licensedCount: catalog.catalogItems.filter((c) => c.license.state === "licensed" || mockLicensed.has(c.id)).length };
  }],
  ["GET", "/catalog/:id", () => catalog.catalogFeatured],
  ["POST", "/licenses", ({ body }) => (mockLicensed.add(body.courseId), { courseId: body.courseId, state: "licensed" })],
  ["POST", "/addons/request", ({ body }) => (mockRequested.set(body.courseId, new Date().toISOString()), catalog.addonRequestResponse)],

  // ── Course Studio (studio.ts) ──
  ["GET", "/courses/studio-home", () => studio.studioHome],
  ["POST", "/courses/ai-draft", ({ scenario }) => (scenario === "brief-short" ? fail(400, studio.briefTooShort.message) : studio.aiDraftStart)],
  ["GET", "/ai/jobs/:id", ({ params, scenario }) => {
    if (scenario === "failed") return studio.aiJobFailed;
    if (scenario === "lesson-failed") return studio.aiJobLessonFailed;
    if (scenario === "done") return studio.aiJobCompleted;
    // Every fourth poll of a job finishes it, so the drafting screen can be watched end to end.
    const n = (jobPolls.get(params.id) ?? 0) + 1;
    jobPolls.set(params.id, n);
    return n >= 4 ? studio.aiJobCompleted : { ...studio.aiJobDrafting, progressPct: 20 + n * 15 };
  }],
  ["POST", "/ai/jobs/:id/cancel", () => undefined],
  ["GET", "/ai/capabilities", () => ({ tools: ["web_search"] })],
  ["POST", "/ai/chat", ({ body }) => {
    const search = body.tools?.includes("web_search");
    const reply = search ? "Mock reply with a source: https://example.org/guide" : "Thanks. Who are the learners?";
    const source = { title: "AI literacy guide", url: "https://example.org/guide" };
    return {
      events: [
        ...(search ? [{ type: "step", step: { tool: "web_search", status: "done", input: "AI literacy guide", results: [source] } }] : []),
        ...(reply.match(/\S+\s*/g) ?? []).map((text: string) => ({ type: "delta", text })),
        { type: "done", reply, sources: search ? [source] : [] },
      ],
    };
  }],
  ["POST", "/ai/attachments", () => ({ id: `att_${Date.now()}` })],
  ["POST", "/ai/lessons/:id/suggest", ({ body }) => ({ ...studio.lessonSuggestionShorten, action: body.action })],
  ["GET", "/courses/:id/studio", ({ scenario }) => (scenario === "blocked" ? studio.studioReviewBlocked : studioState)],
  ["PATCH", "/modules/:mid/lessons/:lid/blocks/:bid", ({ params, body }) => (editStudio((l) => { const b = l.id === params.lid && l.blocks?.find((x) => x.id === params.bid); if (b) b.contentJson = { ...(b.contentJson as object), ...body.contentJson }; }), undefined)],
  ["PATCH", "/modules/:mid/lessons/:lid", ({ params, body }) => (editStudio((l) => { if (l.id === params.lid && body.title) l.title = body.title; }), undefined)],
  ["POST", "/courses/:id/modules", ({ params, body }) => {
    const m = { id: `mod_new_${studioState.modules.length + 1}`, courseId: params.id, title: body.title, sortOrder: studioState.modules.length, lessons: [] };
    studioState = { ...studioState, modules: [...studioState.modules, m] };
    return m;
  }],
  ["POST", "/modules/:mid/lessons", ({ params, body }) => {
    const l = { id: `les_new_${Date.now()}`, moduleId: params.mid, title: body.title, sortOrder: 99, blocks: [{ id: `blk_${Date.now()}`, lessonId: "", type: "text" as const, contentUrl: null, contentKey: null, contentJson: { body: "" }, sortOrder: 0 }] };
    studioState = { ...studioState, modules: studioState.modules.map((m) => (m.id === params.mid ? { ...m, lessons: [...(m.lessons ?? []), l] } : m)) };
    return l;
  }],
  ["PATCH", "/courses/:id/modules/reorder", ({ body }) => { studioState = { ...studioState, modules: [...studioState.modules].sort((a, b) => body.order.indexOf(a.id) - body.order.indexOf(b.id)) }; return undefined; }],
  ["PATCH", "/modules/:mid/lessons/reorder", ({ params, body }) => { studioState = { ...studioState, modules: studioState.modules.map((m) => (m.id === params.mid ? { ...m, lessons: [...(m.lessons ?? [])].sort((a, b) => body.order.indexOf(a.id) - body.order.indexOf(b.id)) } : m)) }; return undefined; }],
  ["GET", "/courses/:id/publish-checks", ({ scenario }) => (scenario === "blocked" ? studio.publishChecksBlocked : studio.publishChecks)],
  // Builder page: the Studio draft has real modules; any other course opens empty so the page renders.
  ["GET", "/courses/:id", ({ params }) => {
    if (params.id === studioState.courseId) return { ...COURSES.find((c) => c.id === params.id), id: params.id, title: studioState.title, status: studioState.status, modules: studioState.modules };
    const c = COURSES.find((x) => x.id === params.id);
    if (!c) fail(404, "Course not found");
    return { ...c, modules: [] };
  }],
  ["POST", "/courses/:id/publish", ({ scenario }) => (scenario === "publish-failed" ? fail(500, studio.publishFailed.message) : studio.publishResponse)],

  // ── settings & billing (settings.ts) ──
  ["GET", "/company", () => mockCompany],
  ["PATCH", "/company", ({ body }) => (mockCompany = { ...mockCompany, ...body })],
  ["POST", "/company/logo", () => ({ logoUrl: "mock-logo" })],
  ["GET", "/company/privacy", () => mockPrivacy],
  ["PATCH", "/company/privacy", ({ body }) => (mockPrivacy = { ...mockPrivacy, ...body })],
  ["GET", "/company/ai-drafts-log", () => settings.aiDraftLog],
  ["GET", "/company/ai-guardrail-log", () => settings.aiGuardrailLog],
  ["GET", "/billing", ({ scenario }) => (scenario === "overdue" ? settings.billingPaymentOverdue : settings.billing)],
  ["POST", "/billing/seat-request", () => settings.seatRequestResponse],
];

// "/enrollments/:id/course" → /^\/enrollments\/([^/]+)\/course$/ plus the param names
const compiled = ROUTES.map(([method, pattern, handler]) => {
  const names: string[] = [];
  const source = pattern.replace(/:([A-Za-z]+)/g, (_m, name: string) => {
    names.push(name);
    return "([^/]+)";
  });
  return { method, regex: new RegExp(`^${source}$`), names, handler };
});

/** Which "METHOD /path" patterns have a mock — used by the adapter test and handy when planning Track B. */
export const mockedRoutes = ROUTES.map(([method, pattern]) => `${method} ${pattern}`);

/** True when a fixture answers this request; apiRequest sends everything else to the real backend. */
export function hasMock(method: string, rawPath: string): boolean {
  const pathname = new URL(rawPath, "http://mock.local").pathname;
  return compiled.some((r) => r.method === method && r.regex.test(pathname));
}

export async function mockRequest<T>(method: string, rawPath: string, body?: unknown): Promise<T> {
  const url = new URL(rawPath, "http://mock.local");
  const scenario = currentScenario();
  await new Promise((r) => setTimeout(r, scenario === "slow" ? 4000 : 150));

  for (const route of compiled) {
    if (route.method !== method) continue;
    const match = route.regex.exec(url.pathname);
    if (!match) continue;
    const params = Object.fromEntries(route.names.map((n, i) => [n, decodeURIComponent(match[i + 1])]));
    return route.handler({ params, query: url.searchParams, body, scenario }) as T;
  }
  return fail(404, `No mock for ${method} ${url.pathname}`);
}
