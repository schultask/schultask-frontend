import type { LessonBlock } from "@/types/shared";

// The content of an "interactive" block, stored in LessonBlock.contentJson. All text is plain text.
// The server checks the same shape (schultask-backend/src/courses/block-content.ts) and the SCORM
// export plays it back, so a new kind needs all three.
export type InteractiveContent =
  | { kind: "accordion"; items: { title: string; body: string }[] }
  | { kind: "flashcards"; cards: { front: string; back: string }[] }
  | { kind: "timeline"; events: { date: string; title: string; body: string }[] };

export type InteractiveKind = InteractiveContent["kind"];

export const INTERACTIVE_KINDS: { kind: InteractiveKind; label: string; description: string; empty: () => InteractiveContent }[] = [
  { kind: "accordion", label: "Accordion", description: "Sections the learner opens one by one", empty: () => ({ kind: "accordion", items: [{ title: "", body: "" }] }) },
  { kind: "flashcards", label: "Flashcards", description: "Cards the learner turns over to see the answer", empty: () => ({ kind: "flashcards", cards: [{ front: "", back: "" }] }) },
  { kind: "timeline", label: "Timeline", description: "Events in order, with a date each", empty: () => ({ kind: "timeline", events: [{ date: "", title: "", body: "" }] }) },
];

const list = <T,>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);

// What a block holds, falling back to an empty accordion for a block that has no kind yet.
export function interactiveContent(block: Pick<LessonBlock, "contentJson">): InteractiveContent {
  const json = (block.contentJson && typeof block.contentJson === "object" ? block.contentJson : {}) as Record<string, unknown>;
  if (json.kind === "flashcards") return { kind: "flashcards", cards: list(json.cards) };
  if (json.kind === "timeline") return { kind: "timeline", events: list(json.events) };
  return { kind: "accordion", items: list(json.items) };
}

export const hasInteractiveContent = (content: InteractiveContent) =>
  content.kind === "accordion" ? content.items.length > 0 : content.kind === "flashcards" ? content.cards.length > 0 : content.events.length > 0;
