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
  (isPlainText(b) && typeof json(b).heading === "string" && json(b).heading !== "") || b.type === "practice" || b.type === "interactive" || (b.type === "text" && json(b).variant === "example");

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
