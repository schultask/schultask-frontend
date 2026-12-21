"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, BookOpen, FileText, Loader2, Mail, Paperclip, Plus, ShieldCheck, Sparkles, X } from "lucide-react";
import type { AiAttachment, AiDraftRequest, AiDraftStart, Language, StudioDraftCard, StudioHome, StudioTone } from "@/types/proposed";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useFeedbackAction } from "@/lib/use-feedback-action";
import { StateButton } from "@/components/ui/state-button";
import { cn } from "@/lib/utils";
import { timeAgo } from "./parts";
import { StudioHeader, outlineBtn } from "./studio-parts";
import { SelectField, type SelectOption } from "@/components/ui/select-field";

// Figma "Studio · 1 Describe the course" (62:1600). One prompt box, four options, up to five attached files; below
// it templates (they fill the prompt, since the frames name no template route) and the drafts in progress.

const AUDIENCES = ["All employees", "Managers", "New hires", "Office staff", "Site and warehouse staff"];
const TONES: { id: StudioTone; label: string }[] = [
  { id: "friendly", label: "Friendly" },
  { id: "formal", label: "Formal" },
  { id: "neutral", label: "Neutral" },
];
const MAX_FILES = 5;
const MAX_BYTES = 20 * 1024 * 1024;
const TEMPLATE_TONES = [
  { tile: "bg-primary-tint text-primary", icon: ShieldCheck },
  { tile: "bg-warning-tint text-warning", icon: Mail },
  { tile: "bg-success-tint text-success", icon: BookOpen },
];

function Pill({ label, value, onChange, options }: { label: string; value: string | number; onChange: (v: string) => void; options: readonly SelectOption[] }) {
  return (
    <div className="flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-1.75 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <SelectField look="inline" aria-label={label} className="text-xs" value={value} onChange={onChange} options={options} />
    </div>
  );
}

type Attached = { key: string; name: string; id?: string; error?: string };

function DraftRow({ d, now }: { d: StudioDraftCard; now: Date }) {
  const kind = {
    review_needed: { tile: "bg-warning-tint text-warning", icon: Sparkles, chip: "bg-warning-tint text-warning", chipText: "AI draft", action: "Review", text: `AI draft ready for review · edited ${timeAgo(d.updatedAt, now).toLowerCase()}` },
    editing: { tile: "bg-primary-tint text-primary", icon: FileText, chip: "bg-secondary text-muted-foreground", chipText: "Draft", action: "Continue", text: `${d.reviewedPct ?? 0}% reviewed · edited ${timeAgo(d.updatedAt, now).toLowerCase()}` },
    generating: { tile: "bg-primary-tint text-primary", icon: Loader2, chip: "bg-primary-tint text-primary", chipText: "Generating", action: "View", text: d.generating ? `Writing lesson ${Math.min(d.generating.writtenLessons + 1, d.generating.totalLessons)} of ${d.generating.totalLessons}…` : "Writing lessons…" },
  }[d.state];
  const Icon = kind.icon;
  const href = d.state === "generating" && d.jobId ? `/admin/studio/${d.courseId}?job=${d.jobId}` : `/admin/studio/${d.courseId}`;
  return (
    <li className="flex items-center gap-3.5 p-3.5">
      <span className={cn("flex size-9.5 shrink-0 items-center justify-center rounded-[10px]", kind.tile)}>
        <Icon className={cn("size-4.75", d.state === "generating" && "animate-spin motion-reduce:animate-none")} strokeWidth={1.75} aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="truncate text-sm font-semibold text-foreground">{d.title}</p>
        <p className="truncate text-xs text-muted-foreground">{kind.text}</p>
      </div>
      <span className={cn("hidden rounded-full px-2.5 py-1 text-xs font-medium sm:inline", kind.chip)}>{kind.chipText}</span>
      <Link href={href} className={outlineBtn}>
        {kind.action}
      </Link>
    </li>
  );
}

export function StudioHomeScreen() {
  const { authFetch, authUpload } = useAuth();
  const router = useRouter();
  const [home, setHome] = useState<StudioHome | null>(null);
  const [homeFailed, setHomeFailed] = useState(false);
  const [brief, setBrief] = useState("");
  const [audience, setAudience] = useState(AUDIENCES[0]);
  const [moduleCount, setModuleCount] = useState(4);
  const [language, setLanguage] = useState<Language>("en");
  const [tone, setTone] = useState<StudioTone>("friendly");
  const [reviewOutline, setReviewOutline] = useState(true);
  const [files, setFiles] = useState<Attached[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const briefRef = useRef<HTMLTextAreaElement>(null);
  const [now] = useState(() => new Date());

  useEffect(() => {
    authFetch<StudioHome>("/courses/studio-home").then(setHome).catch(() => setHomeFailed(true));
  }, [authFetch]);

  async function attach(list: FileList | null) {
    setError(null);
    for (const file of Array.from(list ?? [])) {
      if (files.length >= MAX_FILES) return setError(`You can attach up to ${MAX_FILES} files.`);
      const key = `${file.name}-${file.size}-${Date.now()}`;
      if (file.size > MAX_BYTES) {
        setFiles((f) => [...f, { key, name: file.name, error: "Too large. Maximum is 20 MB." }]);
        continue;
      }
      setFiles((f) => [...f, { key, name: file.name }]);
      try {
        const { id } = await authUpload<AiAttachment>("/ai/attachments", file);
        setFiles((f) => f.map((x) => (x.key === key ? { ...x, id } : x)));
      } catch {
        setFiles((f) => f.map((x) => (x.key === key ? { ...x, error: "Upload failed. Remove it and try again." } : x)));
      }
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  const pending = files.some((f) => !f.id && !f.error);
  const start = useFeedbackAction(async () => {
    setError(null);
    const body: AiDraftRequest = { brief: brief.trim(), audience, moduleCount, language, tone, reviewOutline, attachmentIds: files.flatMap((f) => (f.id ? [f.id] : [])) };
    try {
      const res = await authFetch<AiDraftStart>("/courses/ai-draft", { method: "POST", body });
      router.push(`/admin/studio/${res.courseId}?job=${res.jobId}`);
    } catch (e) {
      setError(e instanceof ApiError && e.status === 404 ? "Course Studio is not available on this server yet." : e instanceof ApiError ? e.message : "Couldn’t start the draft. Try again.");
      throw e;
    }
  });

  function fill(text: string) {
    setBrief(text);
    briefRef.current?.focus();
  }

  return (
    <div className="flex flex-1 flex-col">
      <StudioHeader
        title="AI Course Studio"
        trail={[{ label: "AI Course Studio" }]}
        right={
          <a href="#drafts" className={outlineBtn}>
            <FileText className="size-4" aria-hidden /> My drafts
          </a>
        }
      />
      <div className="mx-auto flex w-full max-w-336 flex-col gap-6 p-4 sm:p-8">

      <section className="relative flex flex-col items-start gap-4.5 overflow-hidden rounded-3xl p-6 text-white sm:p-10" style={{ backgroundImage: "linear-gradient(153deg, #6860ee 0%, #302aa0 71%)" }}>
        <span aria-hidden className="pointer-events-none absolute -top-47.5 left-190 size-115 rounded-full bg-white/8" />
        <span aria-hidden className="pointer-events-none absolute top-52.5 left-225 size-60 rounded-full bg-white/8" />
        <span className="relative flex items-center gap-1.5 rounded-full bg-white/18 px-3 py-1.25 text-xs font-medium">
          <Sparkles className="size-3.25" aria-hidden /> Course Studio · AI
        </span>
        <h2 className="relative text-[28px] leading-tight font-bold tracking-tight sm:text-4xl">What should your team learn?</h2>
        <p className="relative max-w-160 text-[15px] leading-5.75 text-white/84">Describe a topic or attach your own policies. Course Studio drafts modules, lessons and a quiz in about a minute. You review and edit everything before it goes live.</p>
        <div className="relative flex w-full max-w-195 flex-col gap-4 rounded-2xl bg-card p-5 text-foreground">
          <textarea ref={briefRef} value={brief} onChange={(e) => setBrief(e.target.value)} rows={2} aria-label="Describe the course" placeholder="e.g. Practical AI use at work: writing good prompts, protecting customer data and checking AI output." className="min-h-12 w-full resize-none bg-transparent text-[15px] leading-6 outline-none placeholder:text-muted-foreground" />
          <div className="flex flex-wrap gap-2">
            <Pill label="Audience" value={audience} onChange={setAudience} options={AUDIENCES.map((a) => ({ value: a, label: a }))} />
            <Pill label="Length" value={moduleCount} onChange={(v) => setModuleCount(Number(v))} options={[2, 3, 4, 5, 6].map((n) => ({ value: n, label: `${n} modules` }))} />
            <Pill label="Language" value={language} onChange={(v) => setLanguage(v as Language)} options={[{ value: "en", label: "English" }, { value: "de", label: "German" }]} />
            <Pill label="Tone" value={tone} onChange={(v) => setTone(v as StudioTone)} options={TONES.map((t) => ({ value: t.id, label: t.label }))} />
          </div>
          {files.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Attached files">
              {files.map((f) => (
                <li key={f.key} className={cn("flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs", f.error ? "bg-destructive-tint text-destructive" : "bg-secondary text-foreground")}>
                  {!f.id && !f.error ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Paperclip className="size-3.5" aria-hidden />}
                  {f.name}
                  {f.error && <span> · {f.error}</span>}
                  <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles((all) => all.filter((x) => x.key !== f.key))} className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <X className="size-3" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <input ref={fileRef} type="file" multiple accept=".pdf,.docx,.txt,.md" className="sr-only" tabIndex={-1} onChange={(e) => void attach(e.target.files)} />
            <button type="button" onClick={() => fileRef.current?.click()} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2.25 text-[13px] font-medium outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50">
              <Paperclip className="size-4" aria-hidden /> Attach files
            </button>
            <span className="text-xs text-muted-foreground">PDF, DOCX or text · up to {MAX_FILES} files</span>
            <span className="flex-1" />
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input type="checkbox" checked={reviewOutline} onChange={(e) => setReviewOutline(e.target.checked)} className="size-4 accent-primary" />
              Let me check the outline first
            </label>
            <StateButton state={start.state} className="w-42" disabled={!brief.trim() || pending} labels={{ idle: "Generate course", loading: "Starting…", success: "Started" }} onClick={() => void start.run()} />
          </div>
          {error && (
            <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
              <AlertCircle className="size-4" aria-hidden /> {error}
            </p>
          )}
        </div>
        <div className="relative flex flex-wrap items-center gap-2.5">
          <span className="text-[13px] font-medium text-white/80">Try:</span>
          {(home?.quickPrompts ?? []).map((q) => (
            <button key={q} type="button" onClick={() => fill(q)} className="flex items-center gap-1.5 rounded-full bg-white/16 px-3 py-1.5 text-xs font-medium outline-none hover:bg-white/24 focus-visible:ring-[3px] focus-visible:ring-white/60">
              <Sparkles className="size-3" aria-hidden /> {q}
            </button>
          ))}
        </div>
      </section>

      {homeFailed && (
        <p role="alert" className="rounded-lg bg-secondary px-4 py-3 text-[13px] text-muted-foreground">
          Templates and drafts did not load. You can still describe a course above.
        </p>
      )}

      {home && (
        <>
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">Start from a template</h2>
            <span className="flex-1" />
            <Link href="/catalog" className="flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline">
              Browse catalog <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {home.templates.map((t, i) => {
              const tone = TEMPLATE_TONES[i % TEMPLATE_TONES.length];
              const Icon = tone.icon;
              return (
                <button key={t.id} type="button" onClick={() => fill(t.title)} className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-left outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50">
                  <span className={cn("flex h-23 items-center justify-center", tone.tile)}>
                    <Icon className="size-8.5" strokeWidth={1.5} aria-hidden />
                  </span>
                  <span className="flex flex-col items-start gap-1.5 p-4.5">
                    <span className="text-[15px] font-semibold text-foreground">{t.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {t.moduleCount} modules · {t.durationMinutes} min
                    </span>
                    <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">Template</span>
                  </span>
                </button>
              );
            })}
            <Link href="/admin/courses/new" className="flex flex-col items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-border p-4.5 text-center outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50">
              <span className="flex size-10 items-center justify-center rounded-[10px] bg-primary-tint text-primary">
                <Plus className="size-5" aria-hidden />
              </span>
              <span className="text-[15px] font-semibold text-foreground">Start blank</span>
              <span className="text-xs text-muted-foreground">Build modules and lessons by hand</span>
            </Link>
          </div>

          <div id="drafts" className="flex flex-col gap-0.5 scroll-mt-6">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">Continue a draft</h2>
            <p className="text-[13px] text-muted-foreground">Courses you started but have not published</p>
          </div>
          {home.drafts.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border px-6 py-8 text-center text-sm text-muted-foreground">No drafts yet. Describe a course above to start one.</p>
          ) : (
            <ul className="divide-y divide-border rounded-2xl border border-border bg-card p-2">
              {home.drafts.map((d) => (
                <DraftRow key={d.courseId} d={d} now={now} />
              ))}
            </ul>
          )}
        </>
      )}
      </div>
    </div>
  );
}
