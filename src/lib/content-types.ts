import { FileText, Image as ImageIcon, ListChecks, Paperclip, Video, type LucideIcon } from "lucide-react";
import type { LessonContentType } from "@/types/shared";

// Extracted out of the lesson-block editor (originally defined only there)
// so the course-builder's "Course elements" panel and the learner
// course-detail page can share the exact same icon/label mapping instead of
// each keeping its own copy that could drift.
export const CONTENT_TYPES: LessonContentType[] = ["text", "image", "video", "quiz", "file"];

export const CONTENT_TYPE_ICON: Record<LessonContentType, LucideIcon> = {
  text: FileText,
  image: ImageIcon,
  video: Video,
  quiz: ListChecks,
  file: Paperclip,
};

export const CONTENT_TYPE_LABEL: Record<LessonContentType, string> = {
  text: "Text",
  image: "Image",
  video: "Video",
  quiz: "Quiz",
  file: "File",
};

// One line of context per type — used by the block picker's grid, where
// there's room for it.
export const CONTENT_TYPE_DESCRIPTION: Record<LessonContentType, string> = {
  text: "Rich formatted reading content",
  image: "A single image with a caption",
  video: "An uploaded or linked video",
  quiz: "Scored questions with a passing threshold",
  file: "A downloadable attachment or external link",
};

// Pastel per-type tint for icon badges — plain Tailwind palette classes
// (not theme CSS variables), with dark: variants since the builder now
// follows the app's light/dark toggle instead of being forced-light.
export const CONTENT_TYPE_TINT: Record<LessonContentType, string> = {
  text: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  image: "bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300",
  video: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  quiz: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  file: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
};
