"use client";

import { useEffect, useState } from "react";
import DOMPurify from "dompurify";
import { ExternalLink } from "lucide-react";
import type { Lesson, LessonBlock } from "@/types/shared";
import { ProtectedMedia } from "@/components/protected-media";

// DOMPurify needs a real DOM (window/document) — its Node/SSR entry point
// exports a factory with no .sanitize until one is supplied. Sanitizing
// inside an effect (client-only, after mount) rather than at render time
// keeps this out of Next.js's server render pass entirely, and gives the
// server render and the first client render the same "not ready yet"
// output, so there's no hydration mismatch to patch.
export function SanitizedHtml({ html, className }: { html: string; className: string }) {
  const [safe, setSafe] = useState<string | null>(null);
  useEffect(() => {
    setSafe(DOMPurify.sanitize(html));
  }, [html]);
  if (safe === null) return <div className={className} />;
  return <div className={className} dangerouslySetInnerHTML={{ __html: safe }} />;
}

const CONTENT_LABEL: Record<LessonBlock["type"], string> = {
  video: "Open video",
  text: "Read",
  quiz: "Take quiz",
  file: "Download file",
  image: "View image",
};

function textBody(block: LessonBlock): string {
  const json = block.contentJson;
  if (json && typeof json === "object" && "body" in json && typeof json.body === "string") {
    return json.body;
  }
  return "";
}

// Read-only rendering for a single block — shared between the learner
// player, the admin preview, and (as the template this mirrors) the
// exported SCORM package's player.js. Quiz has its own interactive state on
// each side, so it isn't rendered here — callers render their own quiz
// component for `type === "quiz"` blocks instead of calling this. Sanitizes
// on render, not just at authoring time, as defense-in-depth against a
// compromised/malicious manager account targeting other org members.
export function LessonBlockBody({
  block,
  title,
  mediaSrc,
  mediaClassName,
}: {
  block: LessonBlock;
  title: string;
  mediaSrc: string | null;
  mediaClassName?: string;
}) {
  if (block.type === "image" || block.type === "video") {
    if (mediaSrc) {
      return (
        <ProtectedMedia
          type={block.type}
          src={mediaSrc}
          alt={title}
          className={mediaClassName ?? (block.type === "image" ? "max-h-96 w-auto max-w-full" : "w-full")}
        />
      );
    }
    if (block.type === "video" && block.contentUrl) {
      return (
        <a
          href={block.contentUrl}
          target="_blank"
          rel="noreferrer"
          className="flex w-fit items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          {CONTENT_LABEL.video}
          <ExternalLink className="size-3.5" />
        </a>
      );
    }
    return <p className="text-sm text-muted-foreground">No {block.type} attached to this block yet.</p>;
  }

  if (block.type === "file") {
    return block.contentUrl ? (
      <a
        href={block.contentUrl}
        target="_blank"
        rel="noreferrer"
        className="flex w-fit items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        {CONTENT_LABEL.file}
        <ExternalLink className="size-3.5" />
      </a>
    ) : (
      <p className="text-sm text-muted-foreground">No file linked to this block yet.</p>
    );
  }

  const body = textBody(block);
  return body ? (
    <SanitizedHtml html={body} className="rich-content text-sm leading-relaxed text-foreground/80" />
  ) : (
    <p className="text-sm text-muted-foreground">No content attached to this block yet.</p>
  );
}

// Renders every non-quiz block of a lesson in order, with spacing between
// them. Quiz blocks are skipped here — callers interleave their own quiz
// component (keyed by block id) via `renderQuizBlock`, since quiz needs
// interactive state (answers/results) the read-only renderer doesn't have.
export function LessonBlocksBody({
  lesson,
  mediaSrc,
  renderQuizBlock,
}: {
  lesson: Lesson;
  mediaSrc: (block: LessonBlock) => string | null;
  renderQuizBlock: (block: LessonBlock) => React.ReactNode;
}) {
  const blocks = [...lesson.blocks].sort((a, b) => a.sortOrder - b.sortOrder);

  if (blocks.length === 0) {
    return <p className="text-sm text-muted-foreground">This lesson has no content yet.</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      {blocks.map((block) =>
        block.type === "quiz" ? (
          <div key={block.id}>{renderQuizBlock(block)}</div>
        ) : (
          <LessonBlockBody key={block.id} block={block} title={lesson.title} mediaSrc={mediaSrc(block)} />
        ),
      )}
    </div>
  );
}
