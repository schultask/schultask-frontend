import { NextResponse, type NextRequest } from "next/server";

// "/" has no page of its own: it sends visitors to the landing page in their language. German
// browsers get /de, everyone else /en. Reads the Accept-Language header only; sets no cookie.
export function middleware(request: NextRequest) {
  const preferred = request.headers.get("accept-language")?.split(",")[0]?.trim().toLowerCase() ?? "";
  const locale = preferred.startsWith("de") ? "de" : "en";
  const response = NextResponse.redirect(new URL(`/${locale}`, request.url));
  response.headers.set("Vary", "Accept-Language");
  return response;
}

export const config = { matcher: "/" };
