// SYSTEM PAGES — 404 and 500.
// Screens: 404 Not found, 500 Something went wrong
//
// Rules from the spec:
//  - 404 also covers pages a person is not allowed to see (a learner opening /admin gets a 404),
//    so the API answers 404, never 403, for resources the caller cannot see.
//  - 500 shows a short error id support can find in the logs. No stack trace, ever.
import type { ApiErrorBody, SystemErrorPayload } from "@/types/proposed";

export const notFound = {
  statusCode: 404,
  error: "Not Found",
  message: "Not Found",
} satisfies ApiErrorBody;

export const serverError = {
  statusCode: 500,
  error: "Internal Server Error",
  message: "Something went wrong on our side.",
  code: "internal_error",
} satisfies ApiErrorBody;

export const systemPage404 = { statusCode: 404, errorId: null } satisfies SystemErrorPayload;
export const systemPage500 = { statusCode: 500, errorId: "7F3A-91C2" } satisfies SystemErrorPayload;
