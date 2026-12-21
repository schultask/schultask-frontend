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
  const out: number[] = [];
  let page = 0;
  let pageHasBlocks = false;
  let joinNext = false;
  blocks.forEach((block, i) => {
    if (isContinueBlock(block)) {
      if (pageHasBlocks) page++;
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
