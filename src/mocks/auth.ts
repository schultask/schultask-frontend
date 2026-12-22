// AUTH — sign-in, magic link, invite, password reset.
// Screens: /sign-in, /invite/[token], /forgot-password, /reset-password/[token]
//
// EXISTING endpoints (shape = shared.ts):  POST /auth/login · POST /auth/refresh · POST /auth/logout · GET /auth/me
// PROPOSED:  POST /auth/magic-link · GET /invites/:token · POST /invites/:token/accept ·
//            POST /auth/forgot · GET /auth/reset/:token · POST /auth/reset · POST /auth/password-check
// Route naming conflict: Figma says /sign-in, the code has /login (PLAN.md §11.6, open question).
//
// Security rules visible in these payloads:
//  - Wrong password and unknown email return the SAME 401 (no account probing).
//  - Magic-link and forgot-password always return the same "sent" body.
//  - An invalid/expired/used invite token returns the same 410 — it never says which.
import type { AuthTokens, AuthUser } from "@/types/shared";
import type {
  ApiErrorBody,
  ForgotPasswordResponse,
  InvitePreview,
  MagicLinkResponse,
  PasswordCheckResponse,
  ResetTokenStatus,
} from "@/types/proposed";
import { ANNA, JULIA, ORG } from "./base";

// ── POST /auth/login · POST /invites/:token/accept · POST /auth/reset → 200 (EXISTING shape) ──
export const authTokens = {
  accessToken: "mock.access.token",
  refreshToken: "mock.refresh.token",
} satisfies AuthTokens;

// ── GET /auth/me (EXISTING) — after login the client picks /dashboard or /admin from userRoles ──
export const authMeLearner = {
  id: ANNA.id,
  orgId: ORG.id,
  name: ANNA.name,
  email: ANNA.email,
  userRoles: [{ role: { name: "learner" } }],
} satisfies AuthUser;

export const authMeAdmin = {
  id: JULIA.id,
  orgId: ORG.id,
  name: JULIA.name,
  email: JULIA.email,
  userRoles: [{ role: { name: "admin" } }],
} satisfies AuthUser;

// ── Error fixtures ──
export const loginWrongPassword = {
  statusCode: 401,
  error: "Unauthorized",
  message: "Email or password is wrong.",
  code: "invalid_credentials",
  attemptsLeft: 4,
} satisfies ApiErrorBody;

export const loginLockedOut = {
  statusCode: 429,
  error: "Too Many Requests",
  message: "Too many tries. Please wait 15 minutes.",
  code: "locked_out",
  retryAfterSeconds: 900,
} satisfies ApiErrorBody;

// ── POST /auth/magic-link → 200 ──
export const magicLinkSent = {
  sent: true,
  expiresInMinutes: 15,
  resendAfterSeconds: 30,
} satisfies MagicLinkResponse;

// ── GET /invites/:token → 200 ──
export const invitePreview = {
  company: { name: ORG.name, logoUrl: ORG.logoUrl },
  inviter: { name: JULIA.name },
  email: ANNA.email,
  role: "learner",
  expiresAt: "2026-10-10T08:00:00.000Z",
} satisfies InvitePreview;

// ── GET /invites/:token → 410 (expired, used or never existed — same body for all three) ──
export const inviteGone = {
  statusCode: 410,
  error: "Gone",
  message: "This invite expired. Ask your admin for a new one.",
  code: "invite_unavailable",
} satisfies ApiErrorBody;

// ── POST /auth/forgot → 200, identical for known and unknown emails ──
export const forgotPasswordSent = {
  sent: true,
  resendAfterSeconds: 30,
} satisfies ForgotPasswordResponse;

// ── GET /auth/reset/:token → 200 / 410 ──
export const resetTokenValid = {
  valid: true,
  expiresAt: "2026-10-03T09:00:00.000Z",
} satisfies ResetTokenStatus;

export const resetTokenGone = {
  statusCode: 410,
  error: "Gone",
  message: "This link expired. Request a new one.",
  code: "reset_link_expired",
} satisfies ApiErrorBody;

// ── POST /auth/password-check → 200 (live strength check; no composition rules) ──
export const passwordCheckStrong = { ok: true, reason: null } satisfies PasswordCheckResponse;
export const passwordCheckTooCommon = { ok: false, reason: "too_common" } satisfies PasswordCheckResponse;
export const passwordCheckBreached = { ok: false, reason: "breached" } satisfies PasswordCheckResponse;
