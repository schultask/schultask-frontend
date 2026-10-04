"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AlertCircle, Check, SearchX } from "lucide-react";
import type { PublicVerification } from "@/types/proposed";
import { ApiError, apiRequest } from "@/lib/api";
import { formatLongDay } from "@/lib/learner-data";
import { cn } from "@/lib/utils";

// Figma "Public · Verify certificate" (68:1674). Public on purpose: no sign-in, no app shell, and the server
// only returns what is printed on the certificate.

type Result = { kind: "ok"; data: PublicVerification } | { kind: "missing" } | { kind: "error" };

function headline(v: PublicVerification) {
  if (v.status === "valid") return { title: "This certificate is valid", note: `Issued by ${v.issuedByCompany} with Schultask.`, tone: "success" as const };
  if (v.status === "revoked")
    return { title: "This certificate was revoked", note: v.revokedReason ?? "The issuer has withdrawn it.", tone: "destructive" as const };
  return {
    title: "This certificate has expired",
    note: `It was valid until ${v.validUntil ? formatLongDay(v.validUntil) : "an earlier date"}. Ask the issuer to assign the course again.`,
    tone: "warning" as const,
  };
}

const TONE = { success: "bg-success-tint text-success", warning: "bg-warning-tint text-warning", destructive: "bg-destructive-tint text-destructive" } as const;

function Row({ label, value }: { label: string; value: string }) {
  return (
    <>
      <div className="h-px bg-border" />
      <div className="flex items-center justify-between gap-4 py-0.5 text-[13px]">
        <dt className="text-muted-foreground">{label}</dt>
        <dd className="text-right font-semibold text-foreground">{value}</dd>
      </div>
    </>
  );
}

export default function VerifyPage() {
  const { id } = useParams<{ id: string }>();
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let current = true;
    apiRequest<PublicVerification>(`/verify/${encodeURIComponent(id)}`)
      .then((data) => current && setResult({ kind: "ok", data }))
      .catch((e) => current && setResult({ kind: e instanceof ApiError && e.status === 404 ? "missing" : "error" }));
    return () => {
      current = false;
    };
  }, [id]);

  const v = result?.kind === "ok" ? result.data : null;
  const head = v ? headline(v) : null;

  return (
    <main className="flex min-h-dvh flex-col items-center gap-8 bg-background px-4 py-12 sm:p-12">
      <p className="font-logo text-2xl font-semibold tracking-tight text-foreground">Schultask</p>

      <section className="w-full max-w-130 rounded-2xl border border-border bg-card p-6 sm:p-8" aria-live="polite">
        {!result && (
          <div className="flex flex-col items-center gap-4" aria-busy>
            <div className="size-15 skeleton rounded-full" />
            <div className="h-6 w-64 skeleton rounded" />
            <div className="h-48 w-full skeleton rounded" />
          </div>
        )}

        {result && result.kind !== "ok" && (
          <div className="flex flex-col items-center gap-1 text-center">
            <span className={cn("mb-1 flex size-15 items-center justify-center rounded-full", result.kind === "missing" ? "bg-secondary text-muted-foreground" : TONE.warning)}>
              {result.kind === "missing" ? <SearchX className="size-7" aria-hidden /> : <AlertCircle className="size-7" aria-hidden />}
            </span>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">{result.kind === "missing" ? "We can't find this certificate" : "We couldn't check this certificate"}</h1>
            <p className="text-[13px] leading-snug text-muted-foreground">
              {result.kind === "missing" ? "Check the ID on the certificate and try again." : "Something went wrong on our side. Try again in a few minutes."}
            </p>
          </div>
        )}

        {v && head && (
          <div className="flex flex-col gap-5">
            <p className="text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">{v.status}</p>
            <div className="flex flex-col items-center gap-1 text-center">
              <span className={cn("mb-1 flex size-15 items-center justify-center rounded-full", TONE[head.tone])}>
                {v.status === "valid" ? <Check className="size-7" strokeWidth={2.5} aria-hidden /> : <AlertCircle className="size-7" aria-hidden />}
              </span>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">{head.title}</h1>
              <p className="text-[13px] leading-snug text-muted-foreground">{head.note}</p>
            </div>
            <dl className="flex flex-col gap-3">
              <Row label="Holder" value={v.holderName ?? "Name removed"} />
              <Row label="Course" value={v.courseTitle} />
              <Row label="Completed on" value={formatLongDay(v.completedAt)} />
              {v.quizScorePct != null && <Row label="Quiz score" value={`${v.quizScorePct}%`} />}
              {v.validUntil && <Row label="Valid until" value={formatLongDay(v.validUntil)} />}
              <Row label="Certificate ID" value={v.id} />
            </dl>
          </div>
        )}
      </section>

      <p className="max-w-190 text-center text-xs leading-normal text-muted-foreground">
        This page only shows what is printed on the certificate. No sign-in is needed. Admins can turn public verification off in Settings · Data and privacy.
      </p>
    </main>
  );
}
