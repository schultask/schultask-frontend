"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, BookOpen, Check, Clock, Heart, Lock, Plus, Sparkles, Users, ShieldCheck, type LucideIcon } from "lucide-react";
import type { AddonRequest, AddLicenseRequest, CatalogCourse, CatalogCourseDetail, CatalogResponse, CourseCategory, Language } from "@/types/proposed";
import { useAuth } from "@/lib/auth-context";
import { useFeedbackAction } from "@/lib/use-feedback-action";
import { TopBar } from "@/components/top-bar";
import { Button } from "@/components/ui/button";
import { PageFrame, Reveal } from "@/components/page-frame";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { StateButton } from "@/components/ui/state-button";
import { cn } from "@/lib/utils";

// Figma "Admin · Catalog" (66:1618) and "Request add-on dialog" (86:3490). The frames have no preview drawer, so
// that one is a plain side sheet built from the same detail payload as the hero. Filters, hero and cards all read
// GET /catalog (proposed); a licence is POST /licenses, a premium course is a request (POST /addons/request).

const CATEGORIES: { id: CourseCategory | ""; label: string }[] = [
  { id: "", label: "All" },
  { id: "data_protection", label: "Data protection" },
  { id: "security", label: "Security" },
  { id: "safety", label: "Safety" },
  { id: "ai_at_work", label: "AI at work" },
  { id: "hr_and_law", label: "HR and law" },
];
const LENGTHS = [
  { value: 0, label: "Any" },
  { value: 30, label: "Up to 30 min" },
  { value: 45, label: "Up to 45 min" },
  { value: 60, label: "Up to 60 min" },
];
// Cover tint and icon per category (the frames pick them per course; the payload carries only the category).
const COVER: Record<CourseCategory, { tile: string; icon: LucideIcon }> = {
  data_protection: { tile: "bg-primary-tint text-primary", icon: ShieldCheck },
  security: { tile: "bg-destructive-tint text-destructive", icon: Lock },
  safety: { tile: "bg-success-tint text-success", icon: Heart },
  ai_at_work: { tile: "bg-primary-tint text-primary", icon: Sparkles },
  hr_and_law: { tile: "bg-warning-tint text-warning", icon: Users },
};
const LANG = (l: Language[]) => l.map((x) => x.toUpperCase()).join(" ");
const day = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(iso));

const chip = (cls: string, text: string) => <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium", cls)}>{text}</span>;
function coverChip(c: CatalogCourse) {
  if (c.license.state === "licensed") return chip("bg-success-tint text-success", "Licensed");
  if (c.license.state === "unavailable") return chip("bg-secondary text-muted-foreground", "Unavailable");
  return c.tier === "premium" ? chip("bg-warning-tint text-warning", "Premium add-on") : chip("bg-primary-tint text-primary", "Included");
}

type Actions = { onAdded: () => void; onPreview: (c: CatalogCourse) => void; onRequest: (c: CatalogCourse) => void };

function AddButton({ course, onAdded, hero }: { course: CatalogCourse; onAdded: () => void; hero?: boolean }) {
  const { authFetch } = useAuth();
  const add = useFeedbackAction(
    useCallback(async () => {
      const body: AddLicenseRequest = { courseId: course.id };
      await authFetch("/licenses", { method: "POST", body });
      onAdded();
    }, [authFetch, course.id, onAdded]),
  );
  return (
    <StateButton
      state={add.state}
      size={hero ? "default" : "sm"}
      className={hero ? "w-42" : "w-full justify-center py-2.25"}
      idleIcon={hero ? undefined : <Plus className="size-4" aria-hidden />}
      labels={{ idle: "Add to my courses", loading: "Adding…", success: "Added" }}
      onClick={() => void add.run()}
    />
  );
}

/** The one action a card (or the drawer) offers. Same footprint in every state, so cards never change size. */
function CourseAction({ course, a, hero }: { course: CatalogCourse; a: Actions; hero?: boolean }) {
  const { state, requestedAt, unavailableReason } = course.license;
  if (state === "licensed")
    return (
      <div className="flex items-center justify-center gap-2 rounded-lg bg-success-tint py-2.25 text-[13px] font-semibold text-success">
        <Check className="size-4" aria-hidden /> Licensed
      </div>
    );
  if (state === "available") return <AddButton course={course} onAdded={a.onAdded} hero={hero} />;
  if (state === "requested")
    return (
      <button type="button" disabled className="w-full cursor-not-allowed rounded-lg border border-border bg-secondary py-2.25 text-[13px] font-medium text-muted-foreground">
        Requested{requestedAt ? ` ${day(requestedAt)}` : ""}
      </button>
    );
  if (state === "unavailable")
    return (
      <div className="flex flex-col gap-1.5">
        <button type="button" disabled className="w-full cursor-not-allowed rounded-lg border border-border bg-secondary py-2.25 text-[13px] font-medium text-muted-foreground">
          Not available
        </button>
        {unavailableReason && <p className="text-xs text-muted-foreground">{unavailableReason}</p>}
      </div>
    );
  // premium (or any unlicensed premium course): a request, not a purchase
  return course.tier === "premium" ? (
    <button type="button" onClick={() => a.onRequest(course)} className="flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-card py-2.25 text-[13px] font-medium text-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50">
      <Sparkles className="size-4" aria-hidden /> Request add-on
    </button>
  ) : (
    <AddButton course={course} onAdded={a.onAdded} hero={hero} />
  );
}

function CourseCard({ course, a }: { course: CatalogCourse } & { a: Actions }) {
  const cover = COVER[course.category];
  const Icon = cover.icon;
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <div className={cn("flex h-27.5 items-end p-3.5", cover.tile)}>
        <Icon className="size-11" strokeWidth={1.5} aria-hidden />
        <span className="flex-1" />
        {coverChip(course)}
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-4.5">
        <h3 className="text-base font-semibold tracking-tight text-foreground">{course.title}</h3>
        <p className="text-xs leading-4.5 text-muted-foreground">{course.summary}</p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Clock className="size-3.5" aria-hidden />
          {course.moduleCount} modules · {course.durationMinutes} min
          <span className="flex-1" />
          <span className="rounded-full bg-secondary px-2.5 py-1 font-medium">{LANG(course.languages)}</span>
        </div>
        <div className="mt-auto flex flex-col gap-2 pt-1">
          <CourseAction course={course} a={a} />
          <button type="button" onClick={() => a.onPreview(course)} className="text-xs font-medium text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50">
            Preview course
          </button>
        </div>
      </div>
    </article>
  );
}

function Hero({ course, a }: { course: CatalogCourseDetail; a: Actions }) {
  const more = course.moduleCount - Math.min(3, course.modules.length);
  return (
    <section className="relative flex flex-wrap items-center gap-8 overflow-hidden rounded-3xl p-9 text-white" style={{ backgroundImage: "linear-gradient(158deg, #6860ee 0%, #302aa0 71%)" }}>
      <span aria-hidden className="pointer-events-none absolute -top-37.5 left-195 size-105 rounded-full bg-white/8" />
      <div className="relative flex min-w-0 flex-1 basis-96 flex-col items-start gap-3.5">
        <span className="flex items-center gap-1.5 rounded-full bg-white/18 px-3 py-1.25 text-xs font-medium">
          <Sparkles className="size-3.25" aria-hidden /> Most assigned this quarter
        </span>
        <h2 className="text-[32px] leading-tight font-bold tracking-tight">{course.title}</h2>
        <p className="max-w-160 text-[15px] leading-5.75 text-white/84">{course.description}</p>
        <div className="flex flex-wrap gap-2.5">
          {[`${course.moduleCount} modules`, `${course.durationMinutes} min`, course.languages.length > 1 ? "German and English" : course.languages[0] === "de" ? "German" : "English"].map((t) => (
            <span key={t} className="rounded-full bg-white/16 px-2.5 py-1 text-xs font-medium">
              {t}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-42">
            <CourseAction course={course} a={a} hero />
          </div>
          <button type="button" onClick={() => a.onPreview(course)} className="rounded-lg bg-white/18 px-4.5 py-2.75 text-sm font-semibold outline-none hover:bg-white/25 focus-visible:ring-[3px] focus-visible:ring-white/60">
            Preview course
          </button>
        </div>
      </div>
      <div className="relative flex w-full flex-col gap-3 rounded-2xl bg-card p-5.5 text-foreground lg:w-85">
        <p className="text-[13px] font-semibold">Inside the course</p>
        {course.modules.slice(0, 3).map((m, i) => (
          <div key={m.title} className="flex items-center gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-tint text-xs font-semibold text-primary">{i + 1}</span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold">{m.title}</p>
              <p className="text-xs text-muted-foreground">{m.summary}</p>
            </div>
          </div>
        ))}
        {more > 0 && <p className="text-xs font-medium text-primary">+ {more} more modules and a final quiz</p>}
      </div>
    </section>
  );
}

function PreviewSheet({ course, onClose, a }: { course: CatalogCourse | null; onClose: () => void; a: Actions }) {
  const { authFetch } = useAuth();
  const [detail, setDetail] = useState<CatalogCourseDetail | null>(null);
  useEffect(() => {
    setDetail(null);
    if (!course) return;
    let stale = false;
    authFetch<CatalogCourseDetail>(`/catalog/${course.id}`)
      .then((d) => !stale && setDetail(d))
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [authFetch, course]);
  const shown = detail && course && detail.id === course.id ? detail : null;
  return (
    <Sheet open={course !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-110">
        {course && (
          <>
            <SheetHeader className="gap-1 p-6 pb-3">
              <SheetTitle className="text-xl font-semibold">{course.title}</SheetTitle>
              <SheetDescription>
                {course.moduleCount} modules · {course.durationMinutes} min · {LANG(course.languages)}
              </SheetDescription>
            </SheetHeader>
            <div className="flex flex-col gap-5 px-6 pb-6">
              <p className="text-sm leading-relaxed text-muted-foreground">{course.description}</p>
              {shown ? (
                <>
                  <section>
                    <h3 className="mb-2 text-[13px] font-semibold text-foreground">What people learn</h3>
                    <ul className="flex flex-col gap-1.5 text-sm text-foreground">
                      {shown.outcomes.map((o) => (
                        <li key={o} className="flex gap-2">
                          <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> {o}
                        </li>
                      ))}
                    </ul>
                  </section>
                  <section>
                    <h3 className="mb-2 text-[13px] font-semibold text-foreground">Modules</h3>
                    <ol className="flex flex-col gap-3">
                      {shown.modules.map((m, i) => (
                        <li key={m.title} className="flex gap-3">
                          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-tint text-xs font-semibold text-primary">{i + 1}</span>
                          <div>
                            <p className="text-[13px] font-semibold text-foreground">
                              {m.title} <span className="font-normal text-muted-foreground">· {m.durationMinutes} min</span>
                            </p>
                            <p className="text-xs text-muted-foreground">{m.summary}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </section>
                </>
              ) : (
                <div className="h-40 skeleton rounded-xl" aria-busy aria-label="Loading course details" />
              )}
              <CourseAction course={course} a={{ ...a, onRequest: (c) => (onClose(), a.onRequest(c)) }} />
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function RequestDialog({ course, onClose, onSent }: { course: CatalogCourse | null; onClose: () => void; onSent: () => void }) {
  const { authFetch } = useAuth();
  const [note, setNote] = useState("");
  const send = useFeedbackAction(
    useCallback(async () => {
      if (!course) return;
      const body: AddonRequest = { courseId: course.id, ...(note.trim() && { note: note.trim() }) };
      await authFetch("/addons/request", { method: "POST", body });
      onSent();
    }, [authFetch, course, note, onSent]),
  );
  return (
    <Dialog
      open={course !== null}
      onOpenChange={(o) => {
        if (!o) {
          onClose();
          setNote("");
          send.reset();
        }
      }}
    >
      <DialogContent className="max-w-125 gap-4.5 rounded-2xl p-7 sm:max-w-125">
        {course && (
          <>
            <DialogHeader className="flex-row items-center gap-3 text-left">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-primary-tint text-primary">
                <Sparkles className="size-5.5" aria-hidden />
              </span>
              <div className="flex flex-col gap-0.5">
                <DialogTitle className="text-lg font-bold">{course.title}</DialogTitle>
                <DialogDescription className="text-xs">
                  Premium add-on · {course.moduleCount} modules · {course.durationMinutes} min
                </DialogDescription>
              </div>
            </DialogHeader>
            <p className="text-[13px] leading-5 text-muted-foreground">This course is not part of your plan. Send us a request and we reply within one working day with the price. Nothing is charged until you confirm.</p>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-foreground">
              Note for us (optional)
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="e.g. for the 12 people in Sales" className="h-10 rounded-lg border border-border bg-background px-3.5 text-[13px] font-normal text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50" />
            </label>
            {send.state === "error" && (
              <p role="alert" className="text-sm text-destructive">
                Couldn’t send the request. Try again.
              </p>
            )}
            <div className="flex justify-end gap-2.5">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <StateButton
                state={send.state}
                className="w-42"
                labels={{ idle: "Send request", loading: "Sending…", success: "Request sent" }}
                onClick={async () => {
                  if (await send.run()) setTimeout(onClose, 1200);
                }}
              />
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CatalogSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden>
      <div className="skeleton h-72 rounded-3xl" />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-80 rounded-2xl border border-border bg-card p-5">
            <div className="skeleton h-32 rounded-xl" />
            <div className="skeleton mt-4 h-4 w-2/3 rounded" />
            <div className="skeleton mt-3 h-3 w-1/2 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

// Same view the page shows while its data loads; also the route's loading.tsx and the sign-in gap.
export function CatalogLoading() {
  return (
    <PageFrame>
      <TopBar />
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[28px] leading-tight font-semibold tracking-tight text-foreground sm:text-[38px]">Course catalog</h1>
          <p className="text-[15px] text-muted-foreground">Ready-made courses, reviewed for German and EU workplaces. License once, assign to anyone.</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {[20, 28, 24, 20, 24].map((w, i) => (
          <div key={i} className="skeleton h-9.5 rounded-full" style={{ width: `${w * 4}px` }} />
        ))}
      </div>
      <CatalogSkeleton />
    </PageFrame>
  );
}

export function AdminCatalog() {
  const { authFetch } = useAuth();
  const [category, setCategory] = useState<CourseCategory | "">("");
  const [language, setLanguage] = useState<Language | "">("");
  const [maxMinutes, setMaxMinutes] = useState(0);
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [data, setData] = useState<CatalogResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [preview, setPreview] = useState<CatalogCourse | null>(null);
  const [request, setRequest] = useState<CatalogCourse | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setTerm(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(async () => {
    setFailed(false);
    const params = new URLSearchParams();
    if (term) params.set("q", term);
    if (category) params.set("category", category);
    if (language) params.set("language", language);
    if (maxMinutes) params.set("maxMinutes", String(maxMinutes));
    try {
      setData(await authFetch<CatalogResponse>(`/catalog?${params}`));
    } catch {
      setData(null);
      setFailed(true);
    }
  }, [authFetch, term, category, language, maxMinutes]);
  useEffect(() => {
    void load();
  }, [load]);

  const a: Actions = { onAdded: () => void load(), onPreview: setPreview, onRequest: setRequest };
  const filtered = Boolean(term || category || language || maxMinutes);
  const clear = () => {
    setQ("");
    setTerm("");
    setCategory("");
    setLanguage("");
    setMaxMinutes(0);
  };
  const dropdown = "flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-[13px] text-muted-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50";

  return (
    <PageFrame>
      <TopBar onSearch={setQ} />
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[28px] leading-tight font-semibold tracking-tight text-foreground sm:text-[38px]">Course catalog</h1>
          <p className="text-[15px] text-muted-foreground">Ready-made courses, reviewed for German and EU workplaces. License once, assign to anyone.</p>
        </div>
        <span className="flex-1" />
        {data && (
          <span className="flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2.25 text-[13px] font-medium text-foreground">
            <Check className="size-4" aria-hidden /> {data.licensedCount} courses licensed
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filters">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={category === c.id}
            onClick={() => setCategory(c.id)}
            className={cn("rounded-full border px-3.5 py-2 text-[13px] font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50", category === c.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-accent")}
          >
            {c.label}
          </button>
        ))}
        <span className="flex-1" />
        <label className={dropdown}>
          Language
          <select value={language} onChange={(e) => setLanguage(e.target.value as Language | "")} className="bg-transparent font-medium text-foreground outline-none">
            <option value="">DE + EN</option>
            {(data?.availableLanguages ?? ["de", "en"]).map((l) => (
              <option key={l} value={l}>
                {l === "de" ? "German" : "English"}
              </option>
            ))}
          </select>
        </label>
        <label className={dropdown}>
          Length
          <select value={maxMinutes} onChange={(e) => setMaxMinutes(Number(e.target.value))} className="bg-transparent font-medium text-foreground outline-none">
            {LENGTHS.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {failed ? (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-14 text-center">
          <AlertCircle className="size-6 text-destructive" aria-hidden />
          <p className="text-sm text-foreground">The catalog did not load.</p>
          <Button variant="outline" onClick={load}>
            Try again
          </Button>
        </div>
      ) : (
        <Reveal ready={!!data} skeleton={<CatalogSkeleton />} className="flex flex-col gap-6">
          {data && (
            <>
              {data.featured && <Hero course={data.featured} a={a} />}
              <div className="flex flex-col gap-0.5">
                <h2 className="text-[22px] font-semibold tracking-tight text-foreground">All courses</h2>
                <p className="text-[13px] text-muted-foreground">
                  {data.totalCount} courses · {data.licensedCount} licensed
                </p>
              </div>
              {data.items.length === 0 ? (
                <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
                  <BookOpen className="size-6 text-muted-foreground" aria-hidden />
                  <p className="text-sm font-medium text-foreground">{term ? `No courses match “${term}”` : "No courses match these filters"}</p>
                  {filtered && (
                    <Button variant="outline" onClick={clear}>
                      Clear filters
                    </Button>
                  )}
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {data.items.map((c) => (
                    <CourseCard key={c.id} course={c} a={a} />
                  ))}
                </div>
              )}
            </>
          )}
        </Reveal>
      )}

      <PreviewSheet course={preview} onClose={() => setPreview(null)} a={a} />
      <RequestDialog course={request} onClose={() => setRequest(null)} onSent={() => void load()} />
    </PageFrame>
  );
}
