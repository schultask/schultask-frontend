"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Content, Locale } from "./content";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
const fieldCls =
  "h-11 w-full rounded-lg border border-input bg-background px-3 text-[15px] text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50";

type Status = "idle" | "sending" | "done" | "error" | "limited";

// Demo request from the landing page. A plain fetch on purpose: the marketing pages carry no auth,
// no session and no third-party script, so this only talks to our own API when the form is sent.
export function ContactForm({ t, locale }: { t: Content["cta"]["form"]; locale: Locale }) {
  const [status, setStatus] = useState<Status>("idle");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    const data = new FormData(e.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    setStatus("sending");
    try {
      const res = await fetch(`${API_BASE}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: text("name"),
          email: text("email"),
          company: text("company"),
          teamSize: text("teamSize") || undefined,
          message: text("message") || undefined,
          website: text("website") || undefined,
          locale,
        }),
      });
      setStatus(res.ok ? "done" : res.status === 429 ? "limited" : "error");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-6 text-center">
        <CheckCircle2 className="size-10 text-success" aria-hidden />
        <h3 className="text-xl font-semibold text-foreground">{t.successTitle}</h3>
        <p className="max-w-[420px] text-[15px] leading-6 text-muted-foreground">{t.successBody}</p>
      </div>
    );
  }

  const label = "flex flex-col gap-1.5 text-sm font-medium text-foreground";
  return (
    <form onSubmit={submit} className="flex flex-col gap-4 text-left">
      <div className="grid gap-4 md:grid-cols-2">
        <label className={label}>
          {t.name}
          <input name="name" required maxLength={100} autoComplete="name" className={fieldCls} />
        </label>
        <label className={label}>
          {t.email}
          <input name="email" type="email" required maxLength={200} autoComplete="email" className={fieldCls} />
        </label>
        <label className={label}>
          {t.company}
          <input name="company" required maxLength={120} autoComplete="organization" className={fieldCls} />
        </label>
        <label className={label}>
          {t.teamSize}
          <select name="teamSize" defaultValue="" className={fieldCls}>
            <option value="">{t.teamSizePlaceholder}</option>
            {t.teamSizes.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className={label}>
        {t.message}
        <textarea name="message" rows={3} maxLength={2000} className={`${fieldCls} h-auto py-2.5`} />
      </label>
      {/* Honeypot: invisible to people, tempting to bots. */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] size-px opacity-0" />
      {(status === "error" || status === "limited") && (
        <p role="alert" className="text-sm text-destructive">
          {status === "limited" ? t.rateLimited : t.error}
        </p>
      )}
      <Button type="submit" size="cta" disabled={status === "sending"} className="w-full md:w-auto md:self-start">
        {status === "sending" ? t.sending : t.submit}
      </Button>
      <p className="text-[13px] text-muted-foreground">{t.consent}</p>
    </form>
  );
}
