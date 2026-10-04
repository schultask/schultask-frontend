import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  output: "standalone",
  // Lets a second dev server (for example the mock-data one, NEXT_PUBLIC_USE_MOCKS=1) run beside the
  // normal one without sharing — and clobbering — its .next build folder.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Pins the tracing root to this project — without it, Next.js searches
  // upward for the nearest lockfile and can pick up an unrelated one
  // elsewhere on the machine (e.g. a stray lockfile in the home directory).
  outputFileTracingRoot: path.join(__dirname),
  // 90 for the landing-page product screenshots (default 75 softens small text); 75 for everything else.
  images: { qualities: [75, 90] },
};

export default nextConfig;
