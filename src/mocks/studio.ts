// COURSE STUDIO — describe a course (or upload a document), watch the AI draft it, review, publish.
// Screens: /admin/studio (1 Describe), /admin/studio/[id] (2 AI is drafting, 3 Review and edit),
//          Publish confirmation dialog, error + validation states
//
// EXISTING:  POST /ai/generate-outline { courseId, description?, sections? } → { jobId } ·
//            GET /ai/jobs/:id → { status, courseId, error } · POST /ai/chat ·
//            POST /courses/:id/publish · PATCH /lessons/:id (see learner.ts for block shapes)
// PROPOSED:  POST /courses/ai-draft (OPEN QUESTION: replace or wrap /ai/generate-outline — Figma names it ai-draft) ·
//            richer GET /ai/jobs/:id (stages, ETA, live outline) · POST /ai/lessons/:id/suggest ·
//            GET /courses/:id/studio · GET /courses/:id/publish-checks · publish body {visibility, assignNow, dueDate}
//
// The AI job is asynchronous (BullMQ). The page polls GET /ai/jobs/:id every ~1.5 s; each poll returns
// the whole progress object, so a closed tab loses nothing ("You can leave this page").
//
// Design contradiction (PLAN.md §11.6): the design calls this course "AI at work", which already exists
// as Anna's completed course. The mock names the draft "Practical AI use at work" (the brief typed on
// screen 1). Also 3 modules vs "4 modules" in one label — the mock uses 3 modules / 12 lessons.
import type { CourseModule, LessonBlock } from "@/types/shared";
import type {
  AiDraftRequest,
  AiDraftStart,
  AiJobProgress,
  ApiErrorBody,
  AuthoredQuizQuestion,
  LessonSuggestion,
  PublishChecks,
  PublishRequest,
  PublishResponse,
  StudioHome,
  StudioReview,
} from "@/types/proposed";
import { COURSE_ID, TEAMS, courseSummary } from "./base";

const COURSE = COURSE_ID.studioDraft;

// ── Screen 1: GET /courses/studio-home ──
const tpl = (id: string) => {
  const c = courseSummary(id);
  return { id: c.id, title: c.title, moduleCount: c.moduleCount, durationMinutes: c.durationMinutes };
};
export const studioHome = {
  quickPrompts: ["Phishing awareness for office staff", "GDPR basics for new hires", "Safe use of AI tools"],
  templates: [tpl(COURSE_ID.dsgvo), tpl(COURSE_ID.phishing), tpl(COURSE_ID.workplaceSafety)],
  drafts: [
    { courseId: COURSE_ID.remoteWork, title: "Remote work security", state: "review_needed", reviewedPct: null, generating: null, jobId: null, updatedAt: "2026-10-02T16:00:00.000Z" },
    { courseId: COURSE_ID.onboarding, title: "Onboarding essentials", state: "editing", reviewedPct: 60, generating: null, jobId: null, updatedAt: "2026-10-02T11:00:00.000Z" },
    { courseId: "crs_complaints", title: "Handling customer complaints", state: "generating", reviewedPct: null, generating: { writtenLessons: 4, totalLessons: 11 }, jobId: "job_42", updatedAt: "2026-10-03T08:20:00.000Z" },
  ],
} satisfies StudioHome;

// ── POST /courses/ai-draft ──
export const aiDraftRequest = {
  brief: "Practical AI use at work",
  audience: "All employees",
  moduleCount: 3,
  language: "en",
  tone: "friendly",
  attachmentIds: [],
} satisfies AiDraftRequest;
export const aiDraftStart = { jobId: "job_42", courseId: COURSE } satisfies AiDraftStart;

// ── Screen 2: GET /ai/jobs/job_42 while drafting (54%) ──
export const aiJobDrafting = {
  status: "active",
  courseId: COURSE,
  error: null,
  progressPct: 54,
  etaSeconds: 60,
  stages: [
    { key: "reading_brief", state: "done", detail: null },
    { key: "outlining", state: "done", detail: "3 modules and 12 lessons" },
    { key: "writing_lessons", state: "active", detail: "lesson 7 of 12" },
    { key: "creating_quiz", state: "waiting", detail: null },
    { key: "checking", state: "waiting", detail: null },
  ],
  outline: [
    {
      moduleId: "mod_ai_basics",
      title: "Basics of AI at work",
      state: "ready",
      lessons: [
        { lessonId: "les_ai_1", title: "What is generative AI?", state: "ready" },
        { lessonId: "les_ai_2", title: "Writing good prompts", state: "ready" },
        { lessonId: "les_ai_3", title: "Where AI helps and where it does not", state: "ready" },
      ],
    },
    {
      moduleId: "mod_ai_practice",
      title: "In practice",
      state: "writing",
      lessons: [
        { lessonId: "les_ai_4", title: "Using AI for research", state: "ready" },
        { lessonId: "les_ai_5", title: "Summarising documents", state: "ready" },
        { lessonId: "les_ai_6", title: "Drafting emails", state: "ready" },
        { lessonId: "les_ai_7", title: "Checking AI output", state: "writing" },
        { lessonId: null, title: "Protecting customer data", state: "queued" },
      ],
    },
    {
      moduleId: null,
      title: "Rules and responsibilities",
      state: "queued",
      lessons: [
        { lessonId: null, title: "Company AI rules", state: "queued" },
        { lessonId: null, title: "Who is responsible for AI output", state: "queued" },
        { lessonId: null, title: "Reporting problems", state: "queued" },
        { lessonId: null, title: "Final quiz", state: "queued" },
      ],
    },
  ],
} satisfies AiJobProgress;

/** One lesson could not be written. Nothing is lost; other lessons stay. UI offers Retry lesson / Write manually. */
export const aiJobLessonFailed = {
  ...aiJobDrafting,
  progressPct: 62,
  outline: aiJobDrafting.outline.map((m) =>
    m.moduleId === "mod_ai_practice"
      ? { ...m, state: "ready" as const, lessons: m.lessons.map((l) => (l.lessonId === "les_ai_7" ? { ...l, state: "failed" as const } : l)) }
      : m,
  ),
} satisfies AiJobProgress;

export const aiJobCompleted = {
  ...aiJobDrafting,
  status: "completed",
  progressPct: 100,
  etaSeconds: 0,
  stages: aiJobDrafting.stages.map((s) => ({ ...s, state: "done" as const })),
} satisfies AiJobProgress;

export const aiJobFailed = {
  status: "failed",
  courseId: COURSE,
  error: "The AI service did not answer. Your brief is saved.",
  progressPct: 18,
  etaSeconds: null,
  stages: aiJobDrafting.stages.map((s, i) => ({ ...s, state: i === 0 ? ("done" as const) : ("waiting" as const) })),
  outline: [],
} satisfies AiJobProgress;

// ── Validation errors on screen 1 ──
export const briefTooShort = {
  statusCode: 400,
  error: "Bad Request",
  message: "Add a bit more detail so the draft fits your team.",
  code: "brief_too_short",
} satisfies ApiErrorBody;
export const uploadTooLarge = {
  statusCode: 413,
  error: "Payload Too Large",
  message: "Too large. Maximum is 20 MB.",
  code: "upload_too_large",
} satisfies ApiErrorBody;

// ── Screen 3: GET /courses/:id/studio ──
const text = (lessonId: string, id: string, body: string): LessonBlock => ({
  id,
  lessonId,
  type: "text",
  contentUrl: null,
  contentKey: null,
  contentJson: { body },
  sortOrder: 0,
});
// Admin view of a quiz question keeps the answer. Question 2 has no explanation → the warning below.
const promptQuiz: { questions: AuthoredQuizQuestion[]; passingScorePct: number } = {
  passingScorePct: 80,
  questions: [
    {
      id: "q_prompt_1",
      type: "single",
      topic: "Prompts",
      prompt: "Which prompt will give the most useful answer?",
      options: [
        { id: "a", text: "“Write an email.”" },
        { id: "b", text: "“Write a friendly reminder email to a customer about an unpaid invoice, in 80 words.”" },
        { id: "c", text: "“Email please, thanks.”" },
      ],
      correctOptionId: "b",
      explanation: "A good prompt names the task, the audience and the length.",
    },
    {
      id: "q_prompt_2",
      type: "single",
      topic: "Data protection",
      prompt: "May you paste a customer's full name and address into a public AI tool?",
      options: [
        { id: "a", text: "Yes, if it saves time" },
        { id: "b", text: "No" },
      ],
      correctOptionId: "b",
      // explanation intentionally missing
    },
  ],
};

// The "Final quiz" lesson: 4 questions ("Quiz has 4 questions" in the publish dialog).
const finalQuizQuestions = (breakQuestion3: boolean): AuthoredQuizQuestion[] => [
  { id: "q_final_1", type: "single", topic: "Basics", prompt: "What is generative AI?", options: [{ id: "a", text: "Software that creates new text, images or code" }, { id: "b", text: "A search engine" }], correctOptionId: "a", explanation: "It generates new content from patterns in its training data." },
  { id: "q_final_2", type: "single", topic: "Prompts", prompt: "What makes a prompt clear?", options: [{ id: "a", text: "Task, audience and length" }, { id: "b", text: "As few words as possible" }], correctOptionId: "a", explanation: "Clear prompts say what, for whom and how long." },
  // Question 3 is the one the blocked-publish state points at: no correct answer is marked.
  {
    id: "q_final_3",
    type: "single",
    topic: "Data protection",
    prompt: "Which data may go into a public AI tool?",
    options: [{ id: "a", text: "Customer names and addresses" }, { id: "b", text: "Public product descriptions" }],
    ...(breakQuestion3 ? {} : { correctOptionId: "b" }),
    explanation: "Never paste personal or confidential data into a public tool.",
  },
  { id: "q_final_4", type: "single", topic: "Responsibility", prompt: "Who is responsible for a mistake in AI-written text you send?", options: [{ id: "a", text: "The AI tool" }, { id: "b", text: "You" }], correctOptionId: "b", explanation: "The person who sends the text is responsible for it." },
];

const lessonTitles: [string, string][][] = [
  [
    ["les_ai_1", "What is generative AI?"],
    ["les_ai_2", "Writing good prompts"],
    ["les_ai_3", "Where AI helps and where it does not"],
  ],
  [
    ["les_ai_4", "Using AI for research"],
    ["les_ai_5", "Summarising documents"],
    ["les_ai_6", "Drafting emails"],
    ["les_ai_7", "Checking AI output"],
    ["les_ai_8", "Protecting customer data"],
  ],
  [
    ["les_ai_9", "Company AI rules"],
    ["les_ai_10", "Who is responsible for AI output"],
    ["les_ai_11", "Reporting problems"],
    ["les_ai_12", "Final quiz"],
  ],
];
const moduleTitles = ["Basics of AI at work", "In practice", "Rules and responsibilities"];

function buildModules(breakFinalQ3: boolean): CourseModule[] {
  return lessonTitles.map((lessons, mi) => ({
    id: `mod_ai_${mi + 1}`,
    courseId: COURSE,
    title: moduleTitles[mi],
    sortOrder: mi,
    lessons: lessons.map(([id, title], li) => ({
      id,
      moduleId: `mod_ai_${mi + 1}`,
      title,
      sortOrder: li,
      blocks:
        id === "les_ai_2"
          ? [
              text(id, "blk_ai_2_text", "<p>A prompt is the instruction you give an AI tool. Clear prompts get useful answers.</p><h3>Example</h3><p>Weak: “Write an email.”</p><p>Better: “Write a friendly reminder to a customer about an unpaid invoice, in 80 words.”</p><blockquote>Never paste customer names or contract details into a public AI tool.</blockquote>"),
              { id: "blk_ai_2_quiz", lessonId: id, type: "quiz", contentUrl: null, contentKey: null, contentJson: promptQuiz, sortOrder: 1 },
            ]
          : id === "les_ai_12"
            ? [{ id: "blk_ai_12_quiz", lessonId: id, type: "quiz", contentUrl: null, contentKey: null, contentJson: { passingScorePct: 80, questions: finalQuizQuestions(breakFinalQ3) }, sortOrder: 0 }]
            : [text(id, `blk_${id}_text`, `<p>${title}.</p>`)],
    })),
  }));
}
const modules = buildModules(false);

export const studioReview = {
  courseId: COURSE,
  title: "Practical AI use at work",
  status: "draft",
  version: 1,
  aiGenerated: true,
  reviewedLessonCount: 9,
  lessonCount: 12,
  modules,
  lessonMeta: Object.fromEntries(
    lessonTitles.flat().map(([id], i) => [id, { kind: id === "les_ai_12" ? ("quiz" as const) : ("reading" as const), durationMinutes: 4, aiWritten: true, reviewed: i < 9 }]),
  ),
  checks: [
    { id: "chk_level", severity: "ok", message: "Reading level B1, easy to read", lessonId: null },
    { id: "chk_pii", severity: "ok", message: "No personal data found", lessonId: null },
    { id: "chk_expl", severity: "warning", message: "1 quiz question has no explanation", lessonId: "les_ai_2" },
  ],
} satisfies StudioReview;

/** Same draft, but final-quiz question 3 has no correct answer marked → publishChecksBlocked points here. */
export const studioReviewBlocked = {
  ...studioReview,
  modules: buildModules(true),
  checks: [
    { id: "chk_correct", severity: "blocker", message: "Quiz has no correct answer marked in question 3. Fix it before publishing.", lessonId: "les_ai_12" },
    ...studioReview.checks,
  ],
} satisfies StudioReview;

// ── POST /ai/lessons/:id/suggest { action } → 200. Applied only when the admin clicks Accept (PATCH /lessons/:id). ──
export const lessonSuggestionShorten = {
  action: "shorten",
  proposedBodyHtml: "<p>A prompt is the instruction you give an AI tool. Name the task, the audience and the length.</p>",
  estimatedMinutes: 3,
} satisfies LessonSuggestion;

// ── Publish dialog: GET /courses/:id/publish-checks ──
export const publishChecks = {
  canPublish: true,
  summary: { moduleCount: 3, durationMinutes: 48, quizPassMarkPct: 80, languages: ["en"] },
  checks: [
    { id: "chk_reviewed", severity: "ok", message: "12 of 12 lessons reviewed", lessonId: null },
    { id: "chk_quiz", severity: "ok", message: "Quiz has 4 questions", lessonId: null },
    { id: "chk_expl", severity: "warning", message: "1 question has no explanation", lessonId: "les_ai_2" },
  ],
  audience: { everyoneCount: 48, teams: TEAMS },
} satisfies PublishChecks;

/** A check fails → Publish disabled, reason listed with a link to the exact lesson. */
export const publishChecksBlocked = {
  ...publishChecks,
  canPublish: false,
  checks: [
    { id: "chk_correct", severity: "blocker", message: "Quiz has no correct answer marked in question 3. Fix it before publishing.", lessonId: "les_ai_12" },
    ...publishChecks.checks.slice(0, 1),
  ],
} satisfies PublishChecks;

// ── POST /courses/:id/publish (EXISTING route; body is new) ──
export const publishRequest = {
  visibility: "teams",
  teamIds: ["t_dev"],
  assignNow: true,
  dueDate: "2026-10-31",
} satisfies PublishRequest;
export const publishResponse = { courseId: COURSE, status: "published", version: 1, emailedCount: 12 } satisfies PublishResponse;
/** After publish, edits create draft v2; learners mid-course keep v1 until they finish (needs Course.version). */
export const publishFailed = {
  statusCode: 500,
  error: "Internal Server Error",
  message: "The course was not published. Nothing was sent.",
  code: "publish_failed",
} satisfies ApiErrorBody;
