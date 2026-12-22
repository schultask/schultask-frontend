import type { LessonBlock } from "@/types/shared";

// How a reading lesson is cut into pages, one idea at a time. This is a copy of the rule in the backend
// (courses/lesson-pages.ts), which the offline player uses, so keep both the same.
//
// A page starts at a headed paragraph, a practice block, something to open or an example. A "continue" block is an
// explicit break and belongs to no page. A picture beside text (layout left or right) travels with the text after
// it, so the pair is never split across two pages.

const json = (b: LessonBlock): Record<string, unknown> => (b.contentJson && typeof b.contentJson === "object" && !Array.isArray(b.contentJson) ? (b.contentJson as Record<string, unknown>) : {});
const isPlainText = (b: LessonBlock) => b.type === "text" && (json(b).variant === undefined || json(b).variant === "paragraph");
export const isContinueBlock = (b: LessonBlock) => b.type === "text" && json(b).variant === "continue";
export const isSideImage = (b: LessonBlock) => b.type === "image" && (json(b).layout === "left" || json(b).layout === "right");
const startsPage = (b: LessonBlock) =>
  json(b).pageStart === true || (isPlainText(b) && typeof json(b).heading === "string" && json(b).heading !== "") || b.type === "practice" || (b.type === "text" && json(b).variant === "statement") || b.type === "interactive" || (b.type === "text" && json(b).variant === "example");

// A lesson written as one long text block would be one page. Its html is cut at each heading, and a section that is
// still long is cut again between paragraphs, so every piece is a short step. A piece after the first in a section
// carries `pageStart` so it still begins a page. Same rule as explodeLongText in the backend. Nothing is saved.
const MAX_STEP_WORDS = 130;
const words = (html: string) => html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
const headingText = (html: string) => (/^<h[23][^>]*>([\s\S]*?)<\/h[23]>/i.exec(html)?.[1] ?? "").replace(/<[^>]+>/g, "").trim();

function cutSection(html: string): string[] {
  if (words(html) <= MAX_STEP_WORDS * 1.3) return [html];
  const pieces: string[] = [];
  let current = "";
  for (const part of html.split(/(?=<(?:p|ul|ol|blockquote)\b)/i)) {
    if (current && words(current) + words(part) > MAX_STEP_WORDS) {
      pieces.push(current);
      current = "";
    }
    current += part;
  }
  if (current) pieces.push(current);
  return pieces;
}

export function explodeLongText(blocks: LessonBlock[]): LessonBlock[] {
  return blocks.flatMap((block) => {
    const content = json(block);
    const body = content.body;
    if (!isPlainText(block) || typeof body !== "string") return [block];
    const sections = body.split(/(?=<h[23]\b)/i).filter((s) => s.trim() !== "");
    const pieces = sections.flatMap((section) => cutSection(section).map((html, i) => ({ html, firstOfSection: i === 0 })));
    if (pieces.length < 2) return [block];
    return pieces.map(({ html, firstOfSection }, i) => {
      const heading = firstOfSection ? headingText(html) : "";
      const extra = heading ? { heading } : !firstOfSection || i > 0 ? { pageStart: true } : {};
      return { ...block, id: `${block.id}~${i}`, contentJson: { ...content, body: html, ...extra } };
    });
  });
}

/** The page number of every block, counted from 0, or -1 for a continue block. */
export function lessonPages(blocks: LessonBlock[]): number[] {
  const breaksBefore = new Set<number>();
  const raw = breakPages(blocks, breaksBefore);
  return joinShortPages(blocks, raw, breaksBefore);
}

function breakPages(blocks: LessonBlock[], breaksBefore: Set<number>): number[] {
  const out: number[] = [];
  let page = 0;
  let pageHasBlocks = false;
  let joinNext = false;
  blocks.forEach((block, i) => {
    if (isContinueBlock(block)) {
      if (pageHasBlocks) page++;
      breaksBefore.add(page);
      pageHasBlocks = false;
      joinNext = false;
      out.push(-1);
      return;
    }
    const next = blocks[i + 1];
    const leadsText = isSideImage(block) && next !== undefined && startsPage(next);
    if ((startsPage(block) || leadsText) && pageHasBlocks && !joinNext) page++;
    joinNext = leadsText;
    pageHasBlocks = true;
    out.push(page);
  });
  return out;
}

// A page that holds one line on a whole screen looks broken. So after the breaks above, neighbouring pages are
// joined while they still fit one screen. Each block has a rough height in words. A practice or interactive block
// always keeps a screen of its own, and an explicit continue block is never joined across.
export const PAGE_BUDGET = 140;
const TINY_PAGE = 30;
const OWN_SCREEN = 1_000_000;
const wordsIn = (v: unknown): number => (typeof v === "string" ? words(v) : Array.isArray(v) ? v.reduce<number>((n, x) => n + wordsIn(x), 0) : v && typeof v === "object" ? Object.values(v).reduce<number>((n, x) => n + wordsIn(x), 0) : 0);

export function blockWeight(b: LessonBlock): number {
  const c = json(b);
  if (b.type === "practice" || b.type === "interactive") return OWN_SCREEN;
  if (b.type === "image") return isSideImage(b) ? 50 : 90;
  if (b.type === "text") {
    const loud = c.variant === "statement" || c.variant === "quote";
    const own = ["callout", "cards"].includes(String(c.variant)) ? 10 : 0;
    return Math.round(wordsIn(c.body) * (loud ? 2.2 : 1) + wordsIn(c.items) + wordsIn(c.cards) + wordsIn(c.title) + (c.heading ? 8 : 0) + (loud ? 6 : 0) + own);
  }
  return b.type === "acknowledgement" ? 20 : 90;
}

function joinShortPages(blocks: LessonBlock[], raw: number[], breaksBefore: Set<number>): number[] {
  const count = Math.max(-1, ...raw) + 1;
  const weight = Array<number>(count).fill(0);
  blocks.forEach((b, i) => {
    if (raw[i] >= 0) weight[raw[i]] += blockWeight(b);
  });
  const groups: { first: number; weight: number }[] = [];
  const groupOf: number[] = [];
  for (let p = 0; p < count; p++) {
    const last = groups[groups.length - 1];
    if (last && !breaksBefore.has(p) && last.weight + weight[p] <= PAGE_BUDGET) last.weight += weight[p];
    else groups.push({ first: p, weight: weight[p] });
    groupOf[p] = groups.length - 1;
  }
  // A tiny page left alone joins the one before it when the pair is only a little over a screen.
  const into: number[] = groups.map((_, g) => g);
  for (let g = groups.length - 1; g > 0; g--) {
    const at = into[g];
    if (groups[at].weight < TINY_PAGE && !breaksBefore.has(groups[at].first) && groups[g - 1].weight + groups[at].weight <= PAGE_BUDGET * 1.25) {
      groups[g - 1].weight += groups[at].weight;
      into[g] = g - 1;
    }
  }
  const final: number[] = [];
  const numberOf = new Map<number, number>();
  into.forEach((target) => {
    if (!numberOf.has(target)) numberOf.set(target, numberOf.size);
  });
  groups.forEach((_, g) => (final[g] = numberOf.get(into[g])!));
  return raw.map((p) => (p < 0 ? -1 : final[groupOf[p]]));
}

/** Blocks grouped by page, with the continue blocks left out. */
export function groupPages(blocks: LessonBlock[]): LessonBlock[][] {
  const numbers = lessonPages(blocks);
  const pages: LessonBlock[][] = [];
  blocks.forEach((block, i) => {
    if (numbers[i] < 0) return;
    (pages[numbers[i]] ??= []).push(block);
  });
  return pages.filter((p) => p && p.length > 0);
}

/** A picture beside text and the text next to it become one pair, so they can sit side by side. */
export function pairSideBlocks(blocks: LessonBlock[]): (LessonBlock | [LessonBlock, LessonBlock])[] {
  const out: (LessonBlock | [LessonBlock, LessonBlock])[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const next = blocks[i + 1];
    if (isSideImage(blocks[i]) && next?.type === "text") {
      out.push([blocks[i], next]);
      i++;
    } else out.push(blocks[i]);
  }
  return out;
}
