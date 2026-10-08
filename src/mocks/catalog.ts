// CATALOG — ready-made courses the company can license.
// Screens: /catalog (+ Preview drawer, empty search, Request add-on dialog), onboarding step 2
//
// PROPOSED: GET /catalog?q&category&language&maxMinutes · GET /catalog/:id · POST /licenses ·
//           POST /addons/request · GET /billing (add-on status)
// Depends on Phase 15 (PLAN.md §13): Course.orgId nullable, action-aware CASL, a License model and an
// entitlement check in AssignmentsService.create. Until then nothing here can be served.
//
// Rules from the specs:
//  - Filters apply as you type; search is debounced 250 ms (client) over title + description + topics.
//  - A card never changes size between states; `license.state` drives the button:
//      licensed → "Licensed" · available → "Add to my courses" · premium → "Request add-on" ·
//      requested → disabled "Requested 2 Oct" · unavailable → disabled + `unavailableReason` (always say why)
//  - The language filter hides courses without the chosen language (`availableLanguages` feeds the select).
import type {
  AddLicenseRequest,
  AddonRequest,
  CatalogCourse,
  CatalogCourseDetail,
  CatalogResponse,
  LicenseState,
} from "@/types/proposed";
import { COURSE_ID, courseSummary } from "./base";
import { enrolledByCourse } from "./people";

const assigned = (courseId: string) => enrolledByCourse[courseId]?.enrolled ?? 0;
const PLATFORM = "u_platform";
const CREATED = "2026-05-01T09:00:00.000Z";

function entry(
  id: string,
  summary: string,
  topics: string[],
  tier: CatalogCourse["tier"],
  state: LicenseState,
  assignedThisQuarter: number,
  extra: { requestedAt?: string; unavailableReason?: string } = {},
): CatalogCourse {
  const s = courseSummary(id);
  return {
    id: s.id,
    orgId: null,
    title: s.title,
    description: s.description,
    status: "published",
    aiGenerated: false,
    thumbnailKey: null,
    createdBy: PLATFORM,
    createdAt: CREATED,
    updatedAt: "2026-09-15T09:00:00.000Z",
    category: s.category,
    difficulty: s.difficulty,
    moduleCount: s.moduleCount,
    lessonCount: s.lessonCount,
    durationMinutes: s.durationMinutes,
    languages: s.languages,
    summary,
    topics,
    tier,
    license: {
      state,
      requestedAt: extra.requestedAt ?? null,
      unavailableReason: extra.unavailableReason ?? null,
    },
    assignedThisQuarter,
  };
}

export const catalogItems: CatalogCourse[] = [
  entry(COURSE_ID.dsgvo, "The essentials every employee needs to know about personal data.", ["gdpr", "dsgvo", "privacy"], "included", "licensed", assigned(COURSE_ID.dsgvo)),
  entry(COURSE_ID.phishing, "Spot fake emails and links before they cause damage.", ["phishing", "email", "security"], "included", "licensed", assigned(COURSE_ID.phishing)),
  entry(COURSE_ID.workplaceSafety, "Fire safety, first aid and safe working habits.", ["safety", "first aid", "fire"], "included", "licensed", assigned(COURSE_ID.workplaceSafety)),
  entry(COURSE_ID.fireSafety, "Evacuation routes, extinguishers and the alarm drill.", ["fire", "safety"], "included", "licensed", assigned(COURSE_ID.fireSafety)),
  entry(COURSE_ID.aiAtWork, "Use AI tools safely and responsibly in everyday tasks.", ["ai", "prompts"], "included", "licensed", assigned(COURSE_ID.aiAtWork)),
  entry(COURSE_ID.agg, "Know the law, recognise discrimination and respond correctly.", ["agg", "law", "hr"], "included", "licensed", assigned(COURSE_ID.agg)),
  entry(COURSE_ID.safeAi, "Use AI at work without leaking data or trusting wrong answers.", ["ai", "gdpr", "prompts"], "premium", "premium", assigned(COURSE_ID.safeAi)),
  entry(COURSE_ID.infoSec, "Passwords, devices, remote work and incident basics.", ["security", "passwords"], "included", "available", assigned(COURSE_ID.infoSec)),
  entry(COURSE_ID.customerData, "What you may store, share and delete when handling customer data.", ["gdpr", "customers"], "premium", "licensed", assigned(COURSE_ID.customerData)),
];

/** "Most assigned this quarter" — the detail shape also feeds the Preview drawer. */
export const catalogFeatured: CatalogCourseDetail = {
  ...catalogItems[0],
  outcomes: [
    "Explain what counts as personal data",
    "Name the lawful reasons for processing it",
    "Know what to do after a data request",
  ],
  modules: [
    { title: "Basics", summary: "Why it matters and key terms.", durationMinutes: 16 },
    { title: "Lawful reasons", summary: "Consent, contract and legal obligation.", durationMinutes: 13 },
    { title: "In practice", summary: "A final knowledge check on everyday situations.", durationMinutes: 9 },
  ],
};

// ── GET /catalog (no filters) ──
export const catalog = {
  licensedCount: 9,
  totalCount: 24,
  featured: catalogFeatured,
  items: catalogItems,
  availableLanguages: ["de", "en"],
} satisfies CatalogResponse;

// ── GET /catalog?q=gdpr → typing state "3 courses" ──
export const catalogSearchGdpr = {
  ...catalog,
  featured: null,
  totalCount: 3,
  items: catalogItems.filter((c) => c.topics.includes("gdpr")),
} satisfies CatalogResponse;

// ── GET /catalog?q=forklift → empty result: "No courses match “forklift”" + [Clear filters] [Suggest a course] ──
export const catalogNoResults = {
  licensedCount: 9,
  totalCount: 0,
  featured: null,
  items: [],
  availableLanguages: ["de", "en"],
} satisfies CatalogResponse;

// ── Unavailable example: course lacks the company's language. Button disabled; reason always shown. ──
export const catalogUnavailable: CatalogCourse = entry(
  COURSE_ID.agg,
  "Know the law, recognise discrimination and respond correctly.",
  ["agg", "law"],
  "included",
  "unavailable",
  0,
  { unavailableReason: "Only German so far. Your company default is English." },
);

// ── POST /licenses { courseId } → 201 ──
export const addLicenseRequest = { courseId: COURSE_ID.infoSec } satisfies AddLicenseRequest;
export const addLicenseResponse = { courseId: COURSE_ID.infoSec, state: "licensed" } as const;

// ── POST /addons/request { courseId, note } → 201 ──
export const addonRequest = {
  courseId: COURSE_ID.safeAi,
  note: "For the 12 people in Sales",
} satisfies AddonRequest;
export const addonRequestResponse = {
  id: "addon_safe_ai",
  courseId: COURSE_ID.safeAi,
  status: "requested",
  requestedAt: "2026-10-02T09:15:00.000Z",
  replyToEmail: "julia.hartmann@northwind.de",
  replyWithin: "1_working_day",
} as const;
