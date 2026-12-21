import type { LessonBlock } from "@/types/shared";

export type ImageAlign = "left" | "center" | "right";
export type ImageSize = "small" | "medium" | "full";

// Stored in LessonBlock.contentJson of an "image" block, next to its uploaded file.
// layout: stacked in the text flow, or beside the text that follows it (left or right of it).
export type ImageLayout = "top" | "left" | "right";
export type ImageOptions = { alt: string; caption: string; align: ImageAlign; size: ImageSize; layout: ImageLayout };

// The wide banner at the top of a lesson. It shows edge to edge with rounded corners, whatever size is set.
export const isHeroImage = (block: Pick<LessonBlock, "contentJson">) => asRecord(block.contentJson).role === "hero";

const ALIGNS: readonly ImageAlign[] = ["left", "center", "right"];
const SIZES: readonly ImageSize[] = ["small", "medium", "full"];
const LAYOUTS: readonly ImageLayout[] = ["top", "left", "right"];

export const IMAGE_SIZE_CLASS: Record<ImageSize, string> = { small: "w-1/3", medium: "w-2/3", full: "w-full" };
export const IMAGE_ALIGN_CLASS: Record<ImageAlign, string> = { left: "mr-auto", center: "mx-auto", right: "ml-auto" };

// A pin on an image: x and y are percent of the image, so it stays in place at any size.
export type Hotspot = { id: string; x: number; y: number; title: string; body: string };

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export function imageOptions(block: Pick<LessonBlock, "contentJson">): ImageOptions {
  const json = asRecord(block.contentJson);
  const align = ALIGNS.find((a) => a === json.align) ?? "left";
  const size = SIZES.find((x) => x === json.size) ?? "full";
  return {
    alt: typeof json.alt === "string" ? json.alt : "",
    caption: typeof json.caption === "string" ? json.caption : "",
    align,
    size,
    layout: LAYOUTS.find((l) => l === json.layout) ?? "top",
  };
}

export function imageHotspots(block: Pick<LessonBlock, "contentJson">): Hotspot[] {
  const pins = asRecord(block.contentJson).hotspots;
  return Array.isArray(pins) ? (pins as Hotspot[]) : [];
}

// A picture the AI asked for and nobody has added yet. The learner never gets such a block.
export type ImagePlaceholder = { ratio: string; brief: string };

export function imagePlaceholder(block: Pick<LessonBlock, "contentJson">): ImagePlaceholder | null {
  const p = asRecord(asRecord(block.contentJson).placeholder);
  return typeof p.ratio === "string" && typeof p.brief === "string" ? { ratio: p.ratio, brief: p.brief } : null;
}
