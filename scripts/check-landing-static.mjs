// Fails when the built landing page loads anything from another origin (analytics, fonts, CDNs).
// The page promises "no tracking, no cookie banner", so this keeps that promise true.
// Checks both language pages (/en and /de). Run after `next build`: node scripts/check-landing-static.mjs
import { readFileSync } from "node:fs";
import path from "node:path";

const dist = process.env.NEXT_DIST_DIR || ".next";
const html = ["en", "de"].map((l) => readFileSync(path.join(dist, `server/app/${l}.html`), "utf8")).join("\n");

// src / href / action attributes and CSS url() with an absolute or protocol-relative URL.
const external = [...html.matchAll(/(?:src|href|action|poster)=["'](?:https?:)?\/\/([^"'/]+)[^"']*["']|url\(\s*["']?(?:https?:)?\/\/([^"')/]+)/gi)]
  .map((m) => m[1] ?? m[2])
  .filter(Boolean);

if (external.length > 0) {
  console.error(`Landing page references other origins: ${[...new Set(external)].join(", ")}`);
  process.exit(1);
}
console.log("Landing page is self-contained: no other origins referenced.");
