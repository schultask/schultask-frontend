// LEADERBOARD — company-wide ranking by points, with server-side privacy.
// Screen: /leaderboard (also the "Your level" card on /dashboard)
//
// PROPOSED: GET /leaderboard · GET /me/gamification  (no backing schema exists yet — points are most
// plausibly derived from LearningEvent rows, see PLAN.md §14).
//
// PRIVACY CONTRACT (this is the point of this file):
//  - Other people's full names are NEVER in the payload unless the company policy is `full_names`
//    or that person opted in. The server sends the final `displayName` ("M.S.").
//  - The payload carries no userId for other people — `entryId` is opaque.
//  - The signed-in user always appears with their own full name and `isCurrentUser: true`.
//  - Level, level title and points-to-next-level are NOT sent: the client derives them from `points`
//    with src/lib/gamification-levels.ts (Anna: 1278 pts → Level 4, 222 to "Team champion").
import type { LeaderboardResponse, MyGamification } from "@/types/proposed";
import { ANNA } from "./base";

export const leaderboard = {
  policy: "opt_in",
  scope: "company",
  me: { rank: 6, points: 1278, showMyName: false },
  entries: [
    { entryId: "lb_1", rank: 1, displayName: "M.S.", initials: "MS", points: 2200, isCurrentUser: false },
    { entryId: "lb_2", rank: 2, displayName: "J.K.", initials: "JK", points: 1900, isCurrentUser: false },
    { entryId: "lb_3", rank: 3, displayName: "F.W.", initials: "FW", points: 1740, isCurrentUser: false },
    { entryId: "lb_4", rank: 4, displayName: "L.H.", initials: "LH", points: 1655, isCurrentUser: false },
    { entryId: "lb_5", rank: 5, displayName: "T.B.", initials: "TB", points: 1590, isCurrentUser: false },
    { entryId: "lb_6", rank: 6, displayName: ANNA.name, initials: "AS", points: 1278, isCurrentUser: true },
    { entryId: "lb_7", rank: 7, displayName: "N.R.", initials: "NR", points: 1140, isCurrentUser: false },
    { entryId: "lb_8", rank: 8, displayName: "P.M.", initials: "PM", points: 980, isCurrentUser: false },
  ],
} satisfies LeaderboardResponse;

/** Company turned the leaderboard off (Settings → Data & privacy): GET /leaderboard → 404. */

// ── GET /me/gamification ──
export const myGamification = {
  points: 1278,
  weeklyGoalDays: 5,
  streakDays: 3,
} satisfies MyGamification;
