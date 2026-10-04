"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, Maximize, Pause, Play } from "lucide-react";
import type { Lesson, LessonBlock } from "@/types/shared";
import type { VideoBlockJson } from "@/types/proposed";
import { useAuth } from "@/lib/auth-context";
import { downloadBlob } from "@/lib/download";
import { formatBytes, formatClock, sortedBlocks, textJson } from "@/lib/player-model";
import { SanitizedHtml } from "@/components/lesson-content-body";
import { NoteEditor, type LessonNoteState } from "./parts";
import { cn } from "@/lib/utils";

// Figma "Lesson · video" (13:96): a 330px player with our own controls (play, time, scrubber with chapter marks,
// speed, fullscreen) and tabs below: Overview (objectives + resources), Transcript, Notes, Ask Mentor (soon).

const SPEEDS = [1, 1.25, 1.5, 2];
const DIRECT_MEDIA = /\.(mp4|webm|ogg|mov)(\?|#|$)/i;

const videoJson = (block: LessonBlock): VideoBlockJson =>
  block.contentJson && typeof block.contentJson === "object" && !Array.isArray(block.contentJson) ? (block.contentJson as VideoBlockJson) : {};

/** Uploaded videos sit behind auth, so they are fetched as a blob; a direct media URL is played as it is. */
function useVideoSource(block: LessonBlock, contentPath: string) {
  const { authFetchBlob } = useAuth();
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const direct = !block.contentKey && block.contentUrl && DIRECT_MEDIA.test(block.contentUrl) ? block.contentUrl : null;

  useEffect(() => {
    if (!block.contentKey) return;
    let current = true;
    let url: string | null = null;
    setSrc(null);
    setFailed(false);
    authFetchBlob(contentPath)
      .then((blob) => {
        if (!current) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [authFetchBlob, block.contentKey, contentPath]);

  return { src: block.contentKey ? src : direct, loading: !!block.contentKey && !src && !failed, failed };
}

function VideoPlayer({
  block,
  contentPath,
  title,
  kicker,
  onEnded,
  seekRef,
}: {
  block: LessonBlock;
  contentPath: string;
  title: string;
  kicker: string;
  onEnded: () => void;
  seekRef: React.RefObject<((seconds: number) => void) | null>;
}) {
  const json = videoJson(block);
  const { src, loading, failed } = useVideoSource(block, contentPath);
  const videoRef = useRef<HTMLVideoElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(json.durationSeconds ?? 0);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    seekRef.current = (seconds) => {
      const v = videoRef.current;
      if (!v) return;
      v.currentTime = seconds;
      v.play().catch(() => {});
    };
    return () => {
      seekRef.current = null;
    };
  }, [seekRef, src]);

  const toggle = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }, []);

  const cycleSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    setSpeed(next);
    if (videoRef.current) videoRef.current.playbackRate = next;
  };

  const playable = !!src;
  const ratio = duration > 0 ? time / duration : 0;

  return (
    <div ref={boxRef} className="relative h-50 overflow-hidden sm:h-82.5 rounded-[14px] bg-[#0b1220] text-white">
      {playable && (
        <video
          ref={videoRef}
          src={src}
          className={cn("absolute inset-0 size-full bg-black object-contain", !started && "invisible")}
          onClick={toggle}
          onPlay={() => {
            setStarted(true);
            setPlaying(true);
          }}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            onEnded();
          }}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
          preload="metadata"
          playsInline
        />
      )}

      {!started && (
        <>
          <div className="absolute -top-50 left-175 size-130 rounded-full bg-[#13306a]" aria-hidden />
          <div className="absolute top-37.5 -left-25 size-90 rounded-full bg-[#0d3b4b]" aria-hidden />
          <div className="absolute inset-0 flex flex-col justify-center gap-3 px-6 sm:px-12">
            <p className="text-xs font-bold tracking-[0.1em] text-[#00c8ff] uppercase">{kicker}</p>
            <p className="max-w-full text-[26px] sm:max-w-[60%] leading-[1.12] font-extrabold sm:text-[38px]">{json.title ?? title}</p>
          </div>
          <div className="absolute right-6 bottom-12 sm:top-1/2 sm:right-28 sm:bottom-auto sm:-translate-y-1/2">
            {playable ? (
              <button
                type="button"
                onClick={toggle}
                aria-label="Play video"
                className="flex size-18 items-center justify-center rounded-full bg-white text-[#2569ed] outline-none focus-visible:ring-[3px] focus-visible:ring-white/60"
              >
                <Play className="size-7 translate-x-0.5 fill-current" aria-hidden />
              </button>
            ) : block.contentUrl ? (
              <a
                href={block.contentUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#2569ed] outline-none focus-visible:ring-[3px] focus-visible:ring-white/60"
              >
                <ExternalLink className="size-4" aria-hidden />
                Open video
              </a>
            ) : (
              <p className="text-sm text-white/70">{loading ? "Loading video…" : failed ? "Couldn't load this video." : "No video attached yet."}</p>
            )}
          </div>
        </>
      )}

      {playable && (
        <div className="absolute inset-x-0 bottom-0 flex h-9 items-center gap-2 sm:h-13 sm:gap-3 bg-black/55 px-4 text-xs font-semibold">
          <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="flex size-6 items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-white/60">
            {playing ? <Pause className="size-3.5 fill-current" /> : <Play className="size-3.5 fill-current" />}
          </button>
          <span className="w-24 shrink-0 tabular-nums">
            {formatClock(time)} / {formatClock(duration)}
          </span>
          <div className="relative h-4 flex-1">
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={Math.min(time, duration || 0)}
              onChange={(e) => {
                if (videoRef.current) videoRef.current.currentTime = Number(e.target.value);
                setTime(Number(e.target.value));
              }}
              aria-label="Seek"
              className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent accent-[#2569ed] [&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded [&::-moz-range-track]:bg-white/30 [&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded [&::-webkit-slider-runnable-track]:bg-[linear-gradient(to_right,#2569ed_var(--p),rgb(255_255_255/0.3)_var(--p))] [&::-webkit-slider-thumb]:-mt-1 [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
              style={{ "--p": `${ratio * 100}%` } as React.CSSProperties}
            />
            {duration > 0 &&
              (json.chapters ?? []).map((c) => (
                <span key={c.atSeconds} title={c.title} className="pointer-events-none absolute top-1/2 h-1.5 w-0.5 -translate-y-1/2 bg-white" style={{ left: `${(c.atSeconds / duration) * 100}%` }} />
              ))}
          </div>
          <button type="button" onClick={cycleSpeed} aria-label={`Playback speed ${speed}×`} className="hidden w-9 shrink-0 sm:block font-bold outline-none focus-visible:ring-2 focus-visible:ring-white/60">
            {Number.isInteger(speed) ? speed.toFixed(1) : speed}×
          </button>
          <button type="button" onClick={() => void boxRef.current?.requestFullscreen?.()} aria-label="Full screen" className="flex shrink-0 items-center gap-1 font-bold outline-none focus-visible:ring-2 focus-visible:ring-white/60">
            <Maximize className="size-3.5" aria-hidden />
            <span className="hidden sm:inline">Full</span>
          </button>
        </div>
      )}
    </div>
  );
}

function fileLabel(json: Record<string, unknown>) {
  const name = typeof json.fileName === "string" ? json.fileName : "File";
  const mime = typeof json.mimeType === "string" ? json.mimeType : "";
  const ext = mime.includes("pdf") ? "PDF" : mime.includes("word") ? "DOC" : mime.includes("sheet") || mime.includes("excel") ? "XLS" : mime.includes("presentation") ? "PPT" : (name.split(".").pop() ?? "FILE").slice(0, 4).toUpperCase();
  const size = typeof json.sizeBytes === "number" ? formatBytes(json.sizeBytes) : null;
  const kind = mime.includes("wordprocessing") ? "DOCX" : ext;
  return { name, ext, meta: [kind, size].filter(Boolean).join(" · ") };
}

function Resource({ block, contentPath }: { block: LessonBlock; contentPath: string }) {
  const { authFetchBlob } = useAuth();
  const json = (block.contentJson && typeof block.contentJson === "object" ? block.contentJson : {}) as Record<string, unknown>;
  const { name, ext, meta } = fileLabel(json);
  const inner = (
    <>
      <span className="flex size-8.5 shrink-0 items-center justify-center rounded-md bg-primary-tint text-[10px] font-extrabold text-primary">{ext}</span>
      <span className="flex min-w-0 flex-col text-left">
        <span className="truncate text-[13px] font-bold text-foreground">{name}</span>
        <span className="text-[11px] text-muted-foreground">{meta}</span>
      </span>
    </>
  );
  const cls = "flex items-center gap-3 rounded-[10px] border border-border bg-card px-3 py-2.5 outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50";
  if (block.contentKey) {
    return (
      <button type="button" className={cls} onClick={() => authFetchBlob(contentPath).then((b) => downloadBlob(b, name)).catch(() => {})}>
        {inner}
      </button>
    );
  }
  return block.contentUrl ? (
    <a href={block.contentUrl} target="_blank" rel="noreferrer" className={cls}>
      {inner}
    </a>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

type Tab = "overview" | "transcript" | "notes";

export function VideoLesson({
  enrollmentId,
  lesson,
  kicker,
  onEnded,
  note,
  header,
}: {
  header: React.ReactNode;
  enrollmentId: string;
  lesson: Lesson;
  kicker: string;
  onEnded: () => void;
  note: LessonNoteState;
}) {
  const blocks = sortedBlocks(lesson);
  const video = blocks.find((b) => b.type === "video");
  const objectives = blocks.filter((b) => b.type === "text" && textJson(b).body);
  const files = blocks.filter((b) => b.type === "file");
  const transcript = video ? (videoJson(video).transcript ?? []) : [];
  const [tab, setTab] = useState<Tab>("overview");
  const seekRef = useRef<((seconds: number) => void) | null>(null);
  const path = (b: LessonBlock) => `/enrollments/${enrollmentId}/lessons/${lesson.id}/blocks/${b.id}/content`;

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    ...(transcript.length > 0 ? [{ id: "transcript" as const, label: "Transcript" }] : []),
    ...(note.available ? [{ id: "notes" as const, label: note.body ? "Notes (1)" : "Notes" }] : []),
  ];
  const current = tabs.some((t) => t.id === tab) ? tab : "overview";

  if (!video) return <p className="text-sm text-muted-foreground">This lesson has no video yet.</p>;

  return (
    <div className="flex flex-col gap-4">
      <div className="max-lg:order-2">{header}</div>
      <div className="max-lg:order-1">
        <VideoPlayer block={video} contentPath={path(video)} title={lesson.title} kicker={kicker} onEnded={onEnded} seekRef={seekRef} />
      </div>

      <div role="tablist" aria-label="Lesson details" className="flex flex-wrap border-b border-border max-lg:order-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            id={`tab-${t.id}`}
            aria-selected={current === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={cn("h-11 border-b-2 px-4 text-sm font-semibold outline-none focus-visible:bg-accent", current === t.id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}
          >
            {t.label}
          </button>
        ))}
        <button type="button" role="tab" disabled aria-selected={false} className="h-11 cursor-not-allowed px-4 text-sm font-semibold text-muted-foreground/60">
          Ask Mentor · soon
        </button>
      </div>

      {current === "overview" && (
        <div id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" className="grid items-start gap-8 max-lg:order-3 md:grid-cols-[minmax(0,1fr)_340px]">
          {objectives.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <h2 className="text-sm font-extrabold text-foreground">After this lesson you can</h2>
              {objectives.map((b) => (
                <SanitizedHtml
                  key={b.id}
                  html={textJson(b).body ?? ""}
                  className="text-[13px] font-medium text-muted-foreground [&_li]:flex [&_li]:items-center [&_li]:gap-2.5 [&_li]:before:size-2 [&_li]:before:shrink-0 [&_li]:before:rounded-full [&_li]:before:bg-success [&_li]:before:content-[''] [&_ul]:m-0 [&_ul]:flex [&_ul]:list-none [&_ul]:flex-col [&_ul]:gap-2.5 [&_ul]:p-0"
                />
              ))}
            </div>
          )}
          {files.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <h2 className="text-sm font-extrabold text-foreground">Resources</h2>
              {files.map((b) => (
                <Resource key={b.id} block={b} contentPath={path(b)} />
              ))}
            </div>
          )}
          {objectives.length === 0 && files.length === 0 && <p className="text-sm text-muted-foreground">Nothing else for this lesson.</p>}
        </div>
      )}
      {current === "transcript" && (
        <ol id="panel-transcript" role="tabpanel" aria-labelledby="tab-transcript" className="flex max-w-3xl flex-col gap-2 text-[13px] max-lg:order-3">
          {transcript.map((line) => (
            <li key={line.atSeconds} className="flex gap-3">
              <button type="button" onClick={() => seekRef.current?.(line.atSeconds)} className="w-12 shrink-0 text-left font-semibold text-primary tabular-nums hover:underline">
                {formatClock(line.atSeconds)}
              </button>
              <span className="text-muted-foreground">{line.text}</span>
            </li>
          ))}
        </ol>
      )}
      {current === "notes" && (
        <div id="panel-notes" role="tabpanel" aria-labelledby="tab-notes" className="max-w-xl max-lg:order-3">
          <NoteEditor note={note} />
        </div>
      )}
    </div>
  );
}
