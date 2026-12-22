# Mock data = the API contract, in code

Every file here is a typed example of what the backend will send for one area of the new Figma UI
(`Schultask` file, pages **Flows** `2:147` and **Screens** `2:149`). Read a file to see the payload; read
its header comment to see the endpoint, whether it exists, and which screens use it.

**Used through the mock adapter.** `adapter.ts` answers `apiRequest()` from these fixtures when `NEXT_PUBLIC_USE_MOCKS=1`.
Run it next to the normal dev server with `NEXT_DIST_DIR=.next-mock NEXT_PUBLIC_USE_MOCKS=1 npx next dev -p 3100`,
set `localStorage["schultask.refreshToken"]` to any value once, then open a page with `?as=admin` or `?as=learner`.
Open alternate states with `?mock=empty | error | expired | blocked | quiz-failed | publish-failed | slow …` (see the routes in `adapter.ts`).
Pages are rebuilt on these in Track A (`PLAN.md` §11.4); Track B deletes each route from the adapter as the real endpoint ships.

## How the files are typed

- Fixtures are checked with `satisfies` against types, so `npx tsc --noEmit` fails when a mock drifts.
- **Existing endpoints** use the real types from `src/types/shared.ts` (`Enrollment`, `AuthUser`, `AnalyticsOrgOverview`, `NeedsAttentionRow`, `QuizSubmitResult`, …). Extra fields the new UI needs are added by **extending** those types.
- **Proposed endpoints/fields** live in `src/types/proposed.ts`, which is the single place to review the new contract. Nothing in it is implemented in `schultask-backend` yet.

## Rules every payload follows

1. **Raw values only.** ISO dates, numbers, enums, ids. `dueDate: "2026-10-15"`, never "Due 15 Oct · 12 days left". The UI computes labels, deltas, percentages of totals, levels, "peak day", time-left sentences.
2. **Privacy is in the payload, not the UI.**
   - `leaderboard.ts`: others appear as `"M.S."`; no userId; full name only on policy or opt-in.
   - `people.ts`: totals only — never quiz answers.
   - `certificates.ts`: the public verify payload has no email/userId; `holderName: null` after account deletion.
   - `analytics.ts`: exports default to `pseudonymise: true`.
   - `auth.ts`: same response for known and unknown emails; one 410 for any bad invite token.
3. **One dataset.** All ids and facts come from `base.ts`. Totals add up (312 + 74 + 14 = 400; teams sum to 48; analytics rows sum to 400 enrolled).
4. **Error and empty states are fixtures too** (`analytics`, `catalog`, `people`, `studio`, `auth`, `system`).
5. Readable ids (`u_anna`, `crs_dsgvo`) stand in for UUIDs.

## Files

| File | Screens | Endpoints | Status |
|---|---|---|---|
| `base.ts` | — | shared ids, people, courses | not an endpoint |
| `auth.ts` | sign in, invite, forgot/reset | `/auth/login`, `/auth/me`, `/auth/refresh` · `/auth/magic-link`, `/invites/:token(/accept)`, `/auth/forgot`, `/auth/reset(/:token)`, `/auth/password-check` | existing + proposed |
| `profile.ts` | profile, delete dialog, notification bell | `/me`, `/me/export`, `DELETE /me`, `/notifications` | proposed |
| `learner.ts` | welcome, my courses, course details, lesson player, knowledge check | `/enrollments/me`, `/assignments/me`, `/analytics/me/weekly-activity`, `/enrollments/:id/course`, `…/quiz-submit`, `/events` | existing (+ extra fields) |
| `certificates.ts` | course complete, certificate PDF, public verify | `/enrollments/:id/complete`, `/certificates/:id(/pdf)`, `/verify/:id` | proposed |
| `leaderboard.ts` | leaderboard, "Your level" | `/leaderboard`, `/me/gamification` | proposed (no schema) |
| `admin-dashboard.ts` | admin dashboard, first-run onboarding | `/analytics/admin-summary`, `/analytics/needs-attention`, `/reminders`, `/company/onboarding` | existing + proposed |
| `analytics.ts` | analytics (+ empty/error), export dialog | `/analytics/org-overview`, `/reports/export` | existing (+ extra fields) + proposed |
| `people.ts` | people & teams, assignments, assign dialog | `/users`, `/teams`, `/invites`, `/assignments` | existing + proposed |
| `catalog.ts` | catalog, preview drawer, request add-on | `/catalog`, `/licenses`, `/addons/request` | proposed (needs Phase 15) |
| `studio.ts` | Course Studio 1–3, publish dialog | `/ai/generate-outline`, `/ai/jobs/:id`, `/courses/:id/publish` · `/courses/ai-draft`, `/ai/lessons/:id/suggest`, `…/publish-checks` | existing + proposed |
| `settings.ts` | company, data & privacy, plan & billing | `/company`, `/company/privacy`, `/billing`, `/billing/seat-request` | proposed |
| `emails.ts` | assignment, reminder, overdue, certificate-ready | none (queue worker template data) | proposed |
| `adapter.ts` | — | the request switch described above | not a fixture |
| `system.ts` | 404, 500 | error bodies | existing format |

## Older mocks in this folder (superseded)

`catalog-courses.mock.json`, `dashboard-overview.mock.json`, `gamification.mock.json` belong to the previous
design pass and use a different dataset (German course names, 12 learners). They are still imported by
`src/app/catalog/page.tsx` and `src/app/dashboard/page.tsx`, so they stay until those pages are rewritten in
Phases 23–26; delete them then. Do not extend them.

## Known gaps between the design and this dataset

See `PLAN.md` §11.6 for the full list. The ones that change numbers you will see:
course shape (3 modules / 5 lessons / 38 min, not 5 modules / 40 min), Anna's name (Anna Schneider, not
Becker), quiz score 80% (92% is impossible with 5 questions), 48 seats used (design shows 38), and the analytics
numbers. The design shows 400 assigned and 128 active learners for a company of 48; the mocks derive 167 assigned,
73% complete, 14 overdue and 42 active from one assignment model in `people.ts`.

## Checking the dataset

`npx tsc --noEmit` checks every mock against its type. Cross-file facts (totals, ids, privacy) are not caught
by types; when you change a number, change it in `base.ts` or the assignment model in `people.ts` and let the rest derive.
