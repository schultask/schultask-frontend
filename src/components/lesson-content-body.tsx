"use client";

import { ImagePlaceholder } from "@/components/image-placeholder";
import { TextBlockBody } from "@/components/text-block";
import { textJson } from "@/lib/player-model";
import { PracticeBlock } from "@/components/practice-block";
import { createContext, useContext, useEffect, useState } from "react";
import DOMPurify from "dompurify";
import { ExternalLink } from "lucide-react";
import type { Lesson, LessonBlock } from "@/types/shared";
import { ProtectedMedia } from "@/components/protected-media";
import { EMBED_HOSTS, isAllowedEmbedUrl } from "@/lib/embed-hosts";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { IMAGE_ALIGN_CLASS, IMAGE_SIZE_CLASS, imageHotspots, imageOptions, imagePlaceholder, isHeroImage } from "@/lib/image-block";
import { interactiveContent } from "@/lib/interactive";
import { HotspotLayer, InteractiveBody } from "@/components/interactive-body";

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
  audio: "Play audio",
  embed: "Open video",
  acknowledgement: "Confirm",
  interactive: "Open",
  practice: "Practise",
};

// The player provides this so an acknowledgement block can be confirmed. Without it (the admin preview)
// the statement is shown but cannot be confirmed.
export const AcknowledgementContext = createContext<{ acknowledged: Set<string>; confirm: (blockId: string) => Promise<void> } | null>(null);

function AcknowledgementBlock({ block }: { block: LessonBlock }) {
  const ctx = useContext(AcknowledgementContext);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const text = (block.contentJson as { text?: string } | null)?.text?.trim() ?? "";
  if (!text) return <p className="text-sm text-muted-foreground">No statement written for this block yet.</p>;
  const done = ctx?.acknowledged.has(block.id) ?? false;
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <p className="text-sm leading-relaxed text-foreground">{text}</p>
      {done ? (
        <p role="status" className="text-sm font-medium text-success">Confirmed</p>
      ) : (
        <>
          <Button
            className="w-fit"
            disabled={!ctx || busy}
            onClick={async () => {
              setBusy(true);
              setFailed(false);
              try {
                await ctx?.confirm(block.id);
              } catch {
                setFailed(true);
              } finally {
                setBusy(false);
              }
            }}
          >
            I have read and understood this
          </Button>
          {failed && <p role="alert" className="text-xs text-destructive">Could not save your confirmation. Try again.</p>}
        </>
      )}
    </div>
  );
}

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
  if (block.type === "acknowledgement") return <AcknowledgementBlock block={block} />;
  if (block.type === "interactive") return <InteractiveBody content={interactiveContent(block)} />;
  if (block.type === "practice") return <PracticeBlock block={block} />;

  if (block.type === "embed") {
    return isAllowedEmbedUrl(block.contentUrl) ? (
      <div className="aspect-video w-full overflow-hidden rounded-lg border border-border">
        <iframe
          src={block.contentUrl!}
          title={title}
          className="size-full"
          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="fullscreen"
          allowFullScreen
        />
      </div>
    ) : (
      <p className="text-sm text-muted-foreground">This embed is not available. It must be an https address on {EMBED_HOSTS.join(", ")}.</p>
    );
  }

  if (block.type === "image" || block.type === "video" || block.type === "audio") {
    if (mediaSrc && block.type === "image") {
      const image = imageOptions(block);
      return (
        <figure className={cn("flex flex-col gap-2", isHeroImage(block) ? "w-full" : [IMAGE_SIZE_CLASS[image.size], IMAGE_ALIGN_CLASS[image.align]])}>
          <div className={cn("relative", isHeroImage(block) && "overflow-hidden rounded-2xl")}>
            <ProtectedMedia type="image" src={mediaSrc} alt={image.alt || title} className={mediaClassName ?? "h-auto w-full"} />
            <HotspotLayer hotspots={imageHotspots(block)} />
          </div>
          {image.caption && <figcaption className="text-sm text-muted-foreground">{image.caption}</figcaption>}
        </figure>
      );
    }
    const placeholder = block.type === "image" ? imagePlaceholder(block) : null;
    if (placeholder) return <ImagePlaceholder hero={isHeroImage(block)} placeholder={placeholder} caption={imageOptions(block).caption} hint="Learners do not see this box. Add the picture in the lesson editor." />;
    if (mediaSrc) {
      return <ProtectedMedia type={block.type} src={mediaSrc} alt={title} className={mediaClassName ?? "w-full"} />;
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

  if (block.type === "text") {
    const rendered = <TextBlockBody block={block} />;
    return textBody(block) || textJson(block).variant ? rendered : <p className="text-sm text-muted-foreground">No content attached to this block yet.</p>;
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
