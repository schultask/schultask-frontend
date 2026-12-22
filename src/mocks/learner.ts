// LEARNER — home, my courses, course details, lesson player, knowledge check.
// Screens: /dashboard (Welcome), /courses/[id] (Course details), Lesson (video / reading / mobile),
//          Knowledge check (answer feedback, result), Course content (mobile)
//
// EXISTING endpoints (shape = shared.ts; extra fields are marked PROPOSED in types/proposed.ts):
//   GET  /enrollments/me                         → EnrollmentSummary[]   (adds dueDate, nextLesson, modules…)
//   GET  /assignments/me                         → AssignmentTarget[]    (unchanged)
//   GET  /analytics/me/weekly-activity           → WeeklyActivityPoint[] (unchanged)
//   GET  /enrollments/:id/course                 → LearnerCourseView     (quiz answers STRIPPED server-side)
//   POST /enrollments/:id/lessons/:lessonId/complete → Enrollment (the server decides; 409 lesson_locked / blocks_incomplete)
//   POST /enrollments/:id/lessons/:lessonId/blocks/:blockId/quiz-submit → QuizSubmitResult (+ PROPOSED detail)
//   POST /events { verb: "course_started", objectId }   (the only event a client may send)
//
// What is deliberately NOT in these payloads (computed by the UI): "12 days left", "40% complete",
// "2 of 5 lessons", "Level 4", "about 22 min left", the weekly-goal sentence, "Due 15 Oct".
import type {
  AssignmentTarget,
  LessonBlock,
  CourseModule,
  QuizContent,
  WeeklyActivityPoint,
} from "@/types/shared";
import type {
  EnrollmentSummary,
  LearnerCourseView,
  LessonMeta,
  LessonNote,
  ModuleProgress,
  QuizAnswerFeedback,
  QuizSubmitResultDetail,
} from "@/types/proposed";
import { ANNA, COURSE_ID, JULIA, ORG, courseById, courseWithCard } from "./base";

const ENR = {
  dsgvo: "enr_anna_dsgvo",
  safety: "enr_anna_workplace_safety",
  ai: "enr_anna_ai_at_work",
  fire: "enr_anna_fire_safety",
  onboarding: "enr_anna_onboarding",
} as const;
export const ENROLLMENT_ID = ENR;

const assignedBy = { id: JULIA.id, name: JULIA.name };

// ───────────────────────── DSGVO course content (3 modules = 2 + 2 + 1 lessons · 38 min) ─────────────────────────
const M = { basics: "mod_dsgvo_basics", lawful: "mod_dsgvo_lawful", practice: "mod_dsgvo_practice" } as const;
const L = {
  personalData: "les_dsgvo_personal_data", // video, 6 min   — completed
  whyItMatters: "les_dsgvo_why_it_matters", // reading, 10 min — completed
  lawfulReasons: "les_dsgvo_lawful_reasons", // reading, 8 min  — in progress (the "Up next" lesson)
  consentContracts: "les_dsgvo_consent_contracts", // video, 5 min  — not started
  knowledgeCheck: "les_dsgvo_knowledge_check", // quiz, 9 min     — locked until module 2 is complete
} as const;
export const LESSON_ID = L;
export const QUIZ_BLOCK_ID = "blk_dsgvo_final_quiz";

const block = (
  lessonId: string,
  id: string,
  sortOrder: number,
  type: LessonBlock["type"],
  extra: Partial<Pick<LessonBlock, "contentUrl" | "contentJson">> = {},
): LessonBlock => ({
  id,
  lessonId,
  type,
  contentUrl: extra.contentUrl ?? null,
  contentKey: null,
  contentJson: extra.contentJson ?? null,
  sortOrder,
});

// Learner view of a quiz: NO correctOptionId / correctOptionIds (the server strips them).
const finalQuiz: QuizContent = {
  passingScorePct: 80,
  questions: [
    {
      id: "q_1",
      prompt: "What is personal data under the GDPR?",
      options: [
        { id: "a", text: "Any information that relates to an identifiable person" },
        { id: "b", text: "Only a person's name and home address" },
        { id: "c", text: "Only data stored in an HR system" },
      ],
    },
    {
      id: "q_2",
      prompt: "Which of these is personal data under the GDPR?",
      options: [
        { id: "a", text: "A customer's work email address" },
        { id: "b", text: "The company's opening hours" },
        { id: "c", text: "An anonymised total of monthly sales" },
        { id: "d", text: "A public price list" },
      ],
    },
    {
      id: "q_3",
      prompt: "A customer unsubscribes from your newsletter. What must you do?",
      options: [
        { id: "a", text: "Stop using the address for the newsletter" },
        { id: "b", text: "Keep sending it until the end of the month" },
        { id: "c", text: "Ask them to confirm three times" },
      ],
    },
    {
      id: "q_4",
      prompt: "Which lawful reason applies to payroll data sent to the tax office?",
      options: [
        { id: "a", text: "Consent" },
        { id: "b", text: "Legal obligation" },
        { id: "c", text: "Contract" },
      ],
    },
    {
      id: "q_5",
      prompt: "How long do you normally have to answer a request for someone's own data?",
      options: [
        { id: "a", text: "One month" },
        { id: "b", text: "One day" },
        { id: "c", text: "One year" },
      ],
    },
  ],
};

const modules: CourseModule[] = [
  {
    id: M.basics,
    courseId: COURSE_ID.dsgvo,
    title: "Basics",
    sortOrder: 0,
    lessons: [
      {
        id: L.personalData,
        moduleId: M.basics,
        title: "What counts as personal data?",
        sortOrder: 0,
        blocks: [
          block(L.personalData, "blk_pd_video", 0, "video", {
            contentUrl: "https://www.youtube.com/watch?v=mock-personal-data",
            contentJson: { title: "Personal data: more than a name", durationSeconds: 360, hasCaptions: true },
          }),
          block(L.personalData, "blk_pd_outcomes", 1, "text", {
            contentJson: {
              body: "<ul><li>Tell personal data from anonymous data</li><li>Recognise indirect identifiers such as an IP address</li><li>Know which data you handle every day at work</li></ul>",
            },
          }),
          // PROPOSED: file blocks carry name/type/size in contentJson so "Resources" can list them.
          block(L.personalData, "blk_pd_file_policy", 2, "file", {
            contentUrl: "https://files.schultask.eu/mock/data-protection-policy.pdf",
            contentJson: { fileName: "Data protection policy", mimeType: "application/pdf", sizeBytes: 245760 },
          }),
          block(L.personalData, "blk_pd_file_checklist", 3, "file", {
            contentUrl: "https://files.schultask.eu/mock/daily-data-checklist.docx",
            contentJson: {
              fileName: "Daily data checklist",
              mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
              sizeBytes: 38912,
            },
          }),
        ],
      },
      {
        id: L.whyItMatters,
        moduleId: M.basics,
        title: "Why data protection matters",
        sortOrder: 1,
        blocks: [
          block(L.whyItMatters, "blk_why_text", 0, "text", {
            contentJson: {
              body: "<p>Data protection is about people, not paperwork. Every customer, colleague and candidate trusts us with information about them.</p><p>Fines under the GDPR can reach 4% of yearly turnover, but the bigger cost is lost trust.</p>",
            },
          }),
        ],
      },
    ],
  },
  {
    id: M.lawful,
    courseId: COURSE_ID.dsgvo,
    title: "Lawful reasons",
    sortOrder: 1,
    lessons: [
      {
        id: L.lawfulReasons,
        moduleId: M.lawful,
        title: "Lawful reasons for processing",
        sortOrder: 0,
        blocks: [
          block(L.lawfulReasons, "blk_lr_intro", 0, "text", {
            contentJson: {
              heading: "Why a reason is needed",
              body: "You may only process personal data when you have a lawful reason. The GDPR names six. In daily work three of them cover almost everything.",
            },
          }),
          block(L.lawfulReasons, "blk_lr_cards", 1, "text", {
            contentJson: {
              heading: "The three main reasons",
              variant: "cards",
              items: [
                { title: "Contract", body: "You need the data to deliver what a customer or employee signed up for, for example a name and address to ship an order." },
                { title: "Legal obligation", body: "The law requires it, for example payroll data for tax authorities." },
                { title: "Consent", body: "The person agreed freely and clearly, and can withdraw at any time, for example a newsletter sign-up." },
              ],
            },
          }),
          block(L.lawfulReasons, "blk_lr_callout", 2, "text", {
            contentJson: {
              variant: "callout",
              label: "Remember",
              body: "If you are unsure which reason applies, ask your data protection contact before you collect the data.",
            },
          }),
          block(L.lawfulReasons, "blk_lr_example", 3, "text", {
            contentJson: {
              variant: "example",
              title: "Example from daily work",
              body: "Your team sends a customer newsletter. Each address was collected with a clear opt-in, so consent is the lawful reason. If a customer unsubscribes, you must stop using the address for the newsletter.",
            },
          }),
          block(L.lawfulReasons, "blk_lr_check", 4, "text", {
            contentJson: {
              heading: "Check yourself",
              variant: "self_check",
              prompt: "A colleague asks for a customer's phone number to send a private invitation. Which reason applies?",
              answer: "None. A private invitation is not a work purpose, so no lawful reason covers it. Do not share the number.",
            },
          }),
        ],
      },
      {
        id: L.consentContracts,
        moduleId: M.lawful,
        title: "Consent and contracts",
        sortOrder: 1,
        blocks: [
          block(L.consentContracts, "blk_cc_video", 0, "video", {
            contentUrl: "https://www.youtube.com/watch?v=mock-consent-contracts",
            contentJson: { title: "Consent and contracts", durationSeconds: 300, hasCaptions: true },
          }),
        ],
      },
    ],
  },
  {
    id: M.practice,
    courseId: COURSE_ID.dsgvo,
    title: "In practice",
    sortOrder: 2,
    lessons: [
      {
        id: L.knowledgeCheck,
        moduleId: M.practice,
        title: "Knowledge check",
        sortOrder: 0,
        blocks: [block(L.knowledgeCheck, QUIZ_BLOCK_ID, 0, "quiz", { contentJson: finalQuiz })],
      },
    ],
  },
];

const meta = (
  kind: LessonMeta["kind"],
  durationMinutes: number,
  status: LessonMeta["status"],
  extra: Partial<Pick<LessonMeta, "tags" | "quiz">> = {},
): LessonMeta => ({ kind, durationMinutes, status, required: true, tags: extra.tags ?? [], quiz: extra.quiz ?? null });

// Modules unlock in order: module 3 stays locked until module 2 is finished.
const lessonMeta: Record<string, LessonMeta> = {
  [L.personalData]: meta("video", 6, "completed", { tags: ["GDPR Art. 4"] }),
  [L.whyItMatters]: meta("reading", 10, "completed"),
  [L.lawfulReasons]: meta("reading", 8, "in_progress", { tags: ["GDPR Art. 6"] }),
  [L.consentContracts]: meta("video", 5, "not_started", { tags: ["GDPR Art. 6"] }),
  [L.knowledgeCheck]: meta("quiz", 9, "locked", {
    quiz: { questionCount: 5, passMarkPct: 80, attempt: 1, maxAttempts: 3, timed: false },
  }),
};

// ── GET /enrollments/:id/course ──
export const learnerCourseDsgvo = {
  id: ENR.dsgvo,
  userId: ANNA.id,
  courseId: COURSE_ID.dsgvo,
  status: "in_progress",
  progressPct: 40,
  startedAt: "2026-09-30T09:12:00.000Z",
  completedAt: null,
  course: { ...courseById(COURSE_ID.dsgvo), modules },
  dueDate: "2026-10-15",
  assignedBy,
  author: { id: JULIA.id, name: JULIA.name },
  category: "data_protection",
  difficulty: "beginner",
  languages: ["de", "en"],
  topicTags: ["Compliance"],
  learningOutcomes: [
    "Recognise personal data in daily work",
    "Pick the right lawful reason",
    "Answer a data request step by step",
  ],
  lessonMeta,
  currentLessonId: L.lawfulReasons,
  certificate: { available: false, requiredLessonCount: 5, finalQuizPassMarkPct: 80 },
} satisfies LearnerCourseView;

// ── GET /enrollments/me ──
const moduleProgress = (): ModuleProgress[] => [
  { id: M.basics, title: "Basics", lessonCount: 2, completedLessonCount: 2 },
  { id: M.lawful, title: "Lawful reasons", lessonCount: 2, completedLessonCount: 0 },
  { id: M.practice, title: "In practice", lessonCount: 1, completedLessonCount: 0 },
];

export const enrollmentsMe = [
  {
    id: ENR.dsgvo,
    userId: ANNA.id,
    courseId: COURSE_ID.dsgvo,
    status: "in_progress",
    progressPct: 40,
    startedAt: "2026-09-30T09:12:00.000Z",
    completedAt: null,
    course: courseWithCard(COURSE_ID.dsgvo),
    dueDate: "2026-10-15",
    assignedBy,
    completedLessonCount: 2,
    nextLesson: {
      id: L.lawfulReasons,
      title: "Lawful reasons for processing",
      kind: "reading",
      durationMinutes: 8,
      moduleIndex: 2,
      lessonIndex: 3,
    },
    modules: moduleProgress(),
    certificateId: null,
    required: true,
    certificateValidUntil: null,
  },
  {
    id: ENR.safety,
    userId: ANNA.id,
    courseId: COURSE_ID.workplaceSafety,
    status: "not_started",
    progressPct: 0,
    startedAt: null,
    completedAt: null,
    course: courseWithCard(COURSE_ID.workplaceSafety),
    dueDate: "2026-10-30",
    assignedBy,
    completedLessonCount: 0,
    nextLesson: {
      id: "les_ws_intro",
      title: "Why safety at work matters",
      kind: "video",
      durationMinutes: 4,
      moduleIndex: 1,
      lessonIndex: 1,
    },
    modules: [
      { id: "mod_ws_1", title: "Safety basics", lessonCount: 2, completedLessonCount: 0 },
      { id: "mod_ws_2", title: "Fire safety", lessonCount: 2, completedLessonCount: 0 },
      { id: "mod_ws_3", title: "First aid", lessonCount: 2, completedLessonCount: 0 },
      { id: "mod_ws_4", title: "Ergonomics", lessonCount: 2, completedLessonCount: 0 },
      { id: "mod_ws_5", title: "Working on site", lessonCount: 2, completedLessonCount: 0 },
      { id: "mod_ws_6", title: "Final quiz", lessonCount: 1, completedLessonCount: 0 },
    ],
    certificateId: null,
    required: true,
    certificateValidUntil: null,
  },
  {
    id: ENR.ai,
    userId: ANNA.id,
    courseId: COURSE_ID.aiAtWork,
    status: "completed",
    progressPct: 100,
    startedAt: "2026-09-29T08:00:00.000Z",
    completedAt: "2026-10-02T13:40:00.000Z",
    course: courseWithCard(COURSE_ID.aiAtWork),
    dueDate: null,
    assignedBy,
    completedLessonCount: 6,
    nextLesson: null,
    modules: [
      { id: "mod_ai_1", title: "What AI can do", lessonCount: 2, completedLessonCount: 2 },
      { id: "mod_ai_2", title: "Using AI safely", lessonCount: 2, completedLessonCount: 2 },
      { id: "mod_ai_3", title: "Rules and responsibilities", lessonCount: 2, completedLessonCount: 2 },
    ],
    certificateId: "SCH-2026-04790",
    required: true,
    certificateValidUntil: "2027-10-02",
  },
  {
    id: ENR.fire,
    userId: ANNA.id,
    courseId: COURSE_ID.fireSafety,
    status: "in_progress",
    progressPct: 40,
    startedAt: "2026-09-26T10:00:00.000Z",
    completedAt: null,
    course: courseWithCard(COURSE_ID.fireSafety),
    dueDate: "2026-10-01",
    assignedBy: { id: "u_mira", name: "Mira Hoffmann" },
    completedLessonCount: 2,
    nextLesson: { id: "les_fire_3", title: "Using an extinguisher", kind: "video", durationMinutes: 5, moduleIndex: 2, lessonIndex: 3 },
    modules: [
      { id: "mod_fire_1", title: "Evacuation", lessonCount: 2, completedLessonCount: 2 },
      { id: "mod_fire_2", title: "Extinguishers", lessonCount: 2, completedLessonCount: 0 },
      { id: "mod_fire_3", title: "Check", lessonCount: 1, completedLessonCount: 0 },
    ],
    certificateId: null,
    required: true,
    certificateValidUntil: null,
  },
  {
    id: ENR.onboarding,
    userId: ANNA.id,
    courseId: COURSE_ID.onboarding,
    status: "completed",
    progressPct: 100,
    startedAt: "2026-09-20T08:00:00.000Z",
    completedAt: "2026-09-24T12:10:00.000Z",
    course: courseWithCard(COURSE_ID.onboarding),
    dueDate: null,
    assignedBy: null,
    completedLessonCount: 8,
    nextLesson: null,
    modules: [
      { id: "mod_onb_1", title: "Day one", lessonCount: 4, completedLessonCount: 4 },
      { id: "mod_onb_2", title: "Week one", lessonCount: 4, completedLessonCount: 4 },
    ],
    certificateId: "SCH-2026-04512",
    required: false,
    certificateValidUntil: "2027-09-24",
  },
] satisfies EnrollmentSummary[];

// ── GET /assignments/me (EXISTING shape) ──
const assignment = (id: string, courseId: string, dueDate: string | null, createdAt: string): AssignmentTarget => ({
  assignmentId: id,
  userId: ANNA.id,
  assignment: {
    id,
    orgId: ORG.id,
    courseId,
    dueDate,
    createdBy: JULIA.id,
    createdAt,
    course: courseById(courseId),
  },
});
export const assignmentsMe = [
  assignment("asg_dsgvo_sales", COURSE_ID.dsgvo, "2026-10-15T00:00:00.000Z", "2026-10-01T08:00:00.000Z"),
  assignment("asg_safety_sales", COURSE_ID.workplaceSafety, "2026-10-30T00:00:00.000Z", "2026-10-02T08:00:00.000Z"),
  assignment("asg_ai_all", COURSE_ID.aiAtWork, null, "2026-09-25T08:00:00.000Z"),
] satisfies AssignmentTarget[];

// ── GET /analytics/me/weekly-activity — last 7 days; `count` = learning events that day ──
// Active days Mon–Sat = Wed, Fri, Sat → "3 of 5 days" (goal comes from GET /me/gamification).
export const myWeeklyActivity = [
  { date: "2026-09-27", count: 0 },
  { date: "2026-09-28", count: 0 },
  { date: "2026-09-29", count: 0 },
  { date: "2026-09-30", count: 1 },
  { date: "2026-10-01", count: 0 },
  { date: "2026-10-02", count: 2 },
  { date: "2026-10-03", count: 1 },
] satisfies WeeklyActivityPoint[];

// ── Knowledge check ──
// Per-question feedback right after an answer (proposed — the existing route only scores at submit).
export const answerFeedbackQ2 = {
  questionId: "q_2",
  correct: true,
  correctOptionIds: ["a"],
  explanation:
    "Even a work address like anna.becker@company.de points to one individual, so it counts as personal data. Totals and public price lists do not identify anyone. See GDPR Art. 4(1).",
} satisfies QuizAnswerFeedback;

/** POST …/quiz-answer { questionId, answer } → feedback for that question (proposed; the key lives server-side). */
const QUIZ_KEY: Record<string, { correct: string[]; explanation: string }> = {
  q_1: { correct: ["a"], explanation: "Personal data is any information that relates to an identified or identifiable person. See GDPR Art. 4(1)." },
  q_2: { correct: ["a"], explanation: answerFeedbackQ2.explanation },
  q_3: { correct: ["a"], explanation: "Once someone unsubscribes you must stop using their address for that purpose." },
  q_4: { correct: ["b"], explanation: "The law requires the employer to send this data, so no consent is needed." },
  q_5: { correct: ["a"], explanation: "A request for a person's own data must normally be answered within one month." },
};
export function quizAnswerFeedback(questionId: string, answer: string | string[]): QuizAnswerFeedback {
  const key = QUIZ_KEY[questionId];
  const given = Array.isArray(answer) ? answer : [answer];
  const correct = !!key && given.length === key.correct.length && key.correct.every((id) => given.includes(id));
  return { questionId, correct, correctOptionIds: key?.correct ?? [], explanation: key?.explanation ?? "" };
}

// ── GET/PUT /enrollments/:id/lessons/:lessonId/note (proposed) — kept in memory for the session ──
const notes = new Map<string, LessonNote>();
export const getNote = (lessonId: string): LessonNote => notes.get(lessonId) ?? { body: "", updatedAt: null };
export function putNote(lessonId: string, body: string): LessonNote {
  const note = { body, updatedAt: new Date().toISOString() };
  notes.set(lessonId, note);
  return note;
}

// POST …/quiz-submit → 200. The first four fields are the EXISTING QuizSubmitResult; the rest is proposed.
export const quizResultPassed = {
  scorePct: 80,
  correctCount: 4,
  totalCount: 5,
  passed: true,
  passMarkPct: 80,
  attemptNumber: 1,
  byTopic: [
    { topic: "Definitions", correctCount: 2, totalCount: 2 },
    { topic: "Lawful reasons", correctCount: 1, totalCount: 2 },
    { topic: "Rights of individuals", correctCount: 1, totalCount: 1 },
  ],
  toReview: [
    {
      questionId: "q_4",
      prompt: "Which lawful reason applies to payroll data sent to the tax office?",
      yourAnswerText: ["Consent"],
      correctAnswerText: ["Legal obligation"],
      explanation: "The law requires the employer to send this data, so no consent is needed.",
    },
  ],
} satisfies QuizSubmitResultDetail;

/** Below the pass mark: the learner reviews and retries (flow A, step 7→8). */
export const quizResultFailed = {
  scorePct: 60,
  correctCount: 3,
  totalCount: 5,
  passed: false,
  passMarkPct: 80,
  attemptNumber: 1,
  byTopic: [
    { topic: "Definitions", correctCount: 1, totalCount: 2 },
    { topic: "Lawful reasons", correctCount: 1, totalCount: 2 },
    { topic: "Rights of individuals", correctCount: 1, totalCount: 1 },
  ],
  toReview: quizResultPassed.toReview,
} satisfies QuizSubmitResultDetail;

// ── POST /events — what the player emits (EXISTING DTO: verb, objectType, objectId, result?, context?) ──
export const learningEventRequests = [
  { verb: "course_started", objectType: "course", objectId: COURSE_ID.dsgvo },
  { verb: "lesson_completed", objectType: "lesson", objectId: L.personalData, result: { durationSeconds: 372 } },
  { verb: "lesson_completed", objectType: "lesson", objectId: L.whyItMatters, result: { durationSeconds: 590 } },
] as const;
