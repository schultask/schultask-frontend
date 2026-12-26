export type HealthStatus = {
  status: "ok";
  timestamp: string;
};

export type CourseStatus = "draft" | "published";
export type LessonContentType = "video" | "text" | "quiz" | "file" | "image" | "audio" | "embed" | "acknowledgement" | "interactive" | "practice";
export type EnrollmentStatus = "not_started" | "in_progress" | "completed";
export type LearningEventVerb =
  | "course_started"
  | "lesson_completed"
  | "quiz_submitted"
  | "course_completed";

export type AuthUser = {
  id: string;
  orgId: string;
  name: string;
  email: string;
  // Matches what GET /auth/me actually returns (include: userRoles.role) —
  // added so the frontend can gate role-specific UI (e.g. the analytics
  // dashboard) without a second request.
  userRoles: { role: { name: string } }[];
  // True for the person who signed the company up, the only one who sees billing.
  isOwner?: boolean;
};

// Shared by AnalyticsOrgOverview.dau (org-wide) and GET /analytics/me/weekly-activity
// (per-learner) — same {date, count} shape either way.
export type WeeklyActivityPoint = { date: string; count: number };

export type AnalyticsOrgOverview = {
  activeLearners: number;
  completionRate: number;
  coursesInProgress: number;
  dau: WeeklyActivityPoint[];
  courseCompletion: {
    courseId: string;
    title: string;
    enrolledCount: number;
    completedCount: number;
    avgProgressPct: number;
  }[];
};

// A real, ownership-derived ranking (overdue compliance assignments) — not
// a points/streak leaderboard, which nothing in this schema tracks.
export type NeedsAttentionRow = {
  userId: string;
  userName: string;
  courseId: string;
  courseTitle: string;
  dueDate: string;
  daysOverdue: number;
  progressPct: number;
  status: EnrollmentStatus;
};

// Mock/demo data only (src/mocks/gamification.mock.json) — no backend endpoint exists yet.
// Raw inputs only: rank/level/points-to-next-level are derived client-side
// (src/lib/gamification-levels.ts), not carried on these types.
export type LeaderboardEntry = {
  userId: string;
  userName: string;
  points: number;
};

export type BadgeIconKey = "check" | "zap" | "target" | "star" | "award" | "medal";

export type GamificationBadge = {
  id: string;
  label: string;
  icon: BadgeIconKey;
  unlocked: boolean;
};

export type CourseStatsPoint = {
  date: string;
  enrolledCount: number;
  completedCount: number;
  avgProgressPct: number;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

// A lesson's actual content — a lesson holds an ordered list of these, so it
// can mix multiple content types (some text, then an image, then a quiz)
// instead of being pinned to exactly one.
export type LessonBlock = {
  id: string;
  lessonId: string;
  type: LessonContentType;
  contentUrl: string | null;
  // MinIO object key for an uploaded image/video, set once content has been
  // uploaded via POST .../blocks/:blockId/content. Null for text/quiz blocks
  // and for video/file blocks that only carry an external contentUrl.
  contentKey: string | null;
  contentJson: unknown;
  sortOrder: number;
};

export type Lesson = {
  id: string;
  moduleId: string;
  title: string;
  sortOrder: number;
  blocks: LessonBlock[];
};

// Stored in LessonBlock.contentJson when type is "quiz". The learner-facing
// GET /enrollments/:id/course strips correctOptionId/correctOptionIds
// server-side — the admin builder's GET /courses/:id still returns them, so
// QuizQuestion carries the optional fields rather than two separate types.
// `type` defaults to "single" when absent, so quiz data written before
// multi-select existed keeps behaving exactly as it did.
export type QuizOption = { id: string; text: string; /** personality: the result this answer counts towards */ outcome?: string };
export type QuizQuestionType = "single" | "multiple" | "text" | "numeric" | "fill_blank" | "match" | "order" | "hotspot" | "survey" | "essay" | "personality";
export type QuizQuestion = {
  id: string;
  prompt: string;
  options: QuizOption[];
  type?: QuizQuestionType;
  correctOptionId?: string;
  correctOptionIds?: string[];
  // text: typed answers that count as right. numeric: the right number and how far off is still right.
  acceptedAnswers?: string[];
  numericAnswer?: number;
  tolerance?: number;
  // "multiple" with style "words": the options are words in a sentence the learner marks.
  style?: "words";
  // fill_blank: the prompt holds one "___" per gap. blanks[i] lists the answers that fit gap i. With wordBank
  // the learner picks from the answers plus the distractors. The learner only receives blankCount and wordBank.
  blanks?: string[][];
  wordBank?: boolean | string[];
  distractors?: string[];
  blankCount?: number;
  // match: each pair links a left text to one of the options (the right texts). The learner receives no correctOptionId.
  pairs?: { id: string; left: string; correctOptionId?: string }[];
  // order: options are stored in the right order. The server sends them shuffled.
  // hotspot: the learner clicks on the image block imageBlockId (same lesson). regions are the right areas, in
  // percent of the picture. The learner never receives them. The answer is the click as "x,y".
  imageBlockId?: string;
  regions?: { x: number; y: number; w: number; h: number }[];
  // survey, essay and personality have no right answer, so they are left out of the score.
};
export type QuizContent = { questions: QuizQuestion[]; passingScorePct?: number; /** Absent or 0 = unlimited attempts. */ maxAttempts?: number };

export type QuizAnswer = string | string[];
export type QuizSubmitResult = {
  scorePct: number;
  correctCount: number;
  totalCount: number;
  passed: boolean;
};

export type CourseModule = {
  id: string;
  courseId: string;
  title: string;
  sortOrder: number;
  lessons: Lesson[];
};

export type Course = {
  id: string;
  orgId: string;
  title: string;
  description: string | null;
  status: CourseStatus;
  aiGenerated: boolean;
  thumbnailKey: string | null;
  learnerStartedAt?: string | null; // set once a learner started: the course cannot be edited any more
  repeatEveryMonths?: number | null; // mandatory courses start again this many months after completion
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

// Matches GET /assignments/me's real Prisma include
// (assignmentTarget.findMany({ include: { assignment: { include: { course: true } } } })) —
// real data, previously fetched nowhere on the frontend.
export type Assignment = {
  id: string;
  orgId: string;
  courseId: string;
  dueDate: string | null;
  createdBy: string;
  createdAt: string;
  course: Course;
};

export type AssignmentTarget = {
  assignmentId: string;
  userId: string;
  assignment: Assignment;
};

export type Enrollment = {
  id: string;
  userId: string;
  courseId: string;
  status: EnrollmentStatus;
  progressPct: number;
  startedAt: string | null;
  completedAt: string | null;
  course: Course;
};

export type EnrollmentWithCourseDetail = Omit<Enrollment, "course"> & {
  course: Course & { modules: CourseModule[] };
};
