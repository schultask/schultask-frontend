"use client";

import { useCallback, useRef, useState } from "react";
import type { CompanySettings, Language } from "@/types/proposed";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useFeedbackAction } from "@/lib/use-feedback-action";
import { StateButton } from "@/components/ui/state-button";
import { Button } from "@/components/ui/button";
import { Field, SettingsBody, SettingRow, SettingsCard, Switch, fieldCls, useSettingsDoc, useSettingsRole } from "./settings-parts";

// Figma "Admin · Company settings" (86:1714). The frame shows the pass mark as a switch; a percentage cannot be
// on or off, so it is a small select here. Logo upload: PNG or SVG up to 1 MB, checked here and again by the server.

const ZONES = ["Europe/Berlin", "Europe/Vienna", "Europe/Zurich", "Europe/London", "UTC"];
const MAX_LOGO = 1024 * 1024;

function Form({ initial, canEdit }: { initial: CompanySettings; canEdit: boolean }) {
  const { authFetch, authUpload } = useAuth();
  const [f, setF] = useState(initial);
  const [signer, setSigner] = useState(`${initial.certificateSigner.name}, ${initial.certificateSigner.title}`);
  const [logo, setLogo] = useState<string | null>(initial.logoUrl);
  const [logoError, setLogoError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const save = useFeedbackAction(
    useCallback(async () => {
      const [name, ...rest] = signer.split(",");
      const body: Partial<CompanySettings> = { ...f, certificateSigner: { name: name.trim(), title: rest.join(",").trim() } };
      await authFetch("/company", { method: "PATCH", body });
    }, [authFetch, f, signer]),
  );

  async function pickLogo(file: File | undefined) {
    if (!file) return;
    setLogoError(null);
    if (!/^image\/(png|svg\+xml)$/.test(file.type)) return setLogoError("Use a PNG or SVG file.");
    if (file.size > MAX_LOGO) return setLogoError("The logo is larger than 1 MB. Choose a smaller file.");
    try {
      await authUpload("/company/logo", file);
      setLogo(URL.createObjectURL(file));
    } catch (e) {
      setLogoError(e instanceof ApiError && e.details.code === "logo_too_large" ? "The logo is larger than 1 MB. Choose a smaller file." : "Couldn’t upload the logo. Try again.");
    }
  }

  const set = <K extends keyof CompanySettings>(k: K, v: CompanySettings[K]) => setF((x) => ({ ...x, [k]: v }));
  const zones = ZONES.includes(f.timeZone) ? ZONES : [f.timeZone, ...ZONES];

  return (
    <>
      {!canEdit && <p className="rounded-lg bg-secondary px-4 py-3 text-[13px] text-muted-foreground">Only admins can change these settings.</p>}
      <SettingsCard title="Company" subtitle="Shown to your learners in emails, certificates and the sign-in page.">
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {logo ? <img src={logo} alt={`${f.name} logo`} className="size-18 rounded-xl bg-muted object-contain" /> : <span className="flex size-18 items-center justify-center rounded-xl bg-muted text-lg font-bold text-muted-foreground" aria-hidden>{f.name.trim().slice(0, 2).toUpperCase()}</span>}
          <div className="flex flex-col gap-1.5">
            <input ref={fileRef} type="file" accept="image/png,image/svg+xml" className="sr-only" tabIndex={-1} onChange={(e) => void pickLogo(e.target.files?.[0])} />
            <Button variant="outline" disabled={!canEdit} className="w-30" onClick={() => fileRef.current?.click()}>
              Upload logo
            </Button>
            <p className={logoError ? "text-[11px] text-destructive" : "text-[11px] text-muted-foreground"} role={logoError ? "alert" : undefined}>
              {logoError ?? "PNG or SVG, square, up to 1 MB. Appears on certificates."}
            </p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Company name">
            <input className={fieldCls} value={f.name} disabled={!canEdit} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field label="Default language">
            <select className={fieldCls} value={f.defaultLanguage} disabled={!canEdit} onChange={(e) => set("defaultLanguage", e.target.value as Language)}>
              <option value="de">Deutsch</option>
              <option value="en">English</option>
            </select>
          </Field>
          <Field label="Time zone">
            <select className={fieldCls} value={f.timeZone} disabled={!canEdit} onChange={(e) => set("timeZone", e.target.value)}>
              {zones.map((z) => (
                <option key={z}>{z}</option>
              ))}
            </select>
          </Field>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Contact for learners" hint={'Shown in emails as "Questions?"'}>
            <input type="email" className={fieldCls} value={f.contactEmail} disabled={!canEdit} onChange={(e) => set("contactEmail", e.target.value)} />
          </Field>
          <Field label="Certificate signer" hint="Name, title">
            <input className={fieldCls} value={signer} disabled={!canEdit} onChange={(e) => setSigner(e.target.value)} />
          </Field>
        </div>
        {save.state === "error" && (
          <p role="alert" className="text-sm text-destructive">
            Couldn’t save the changes. Check the fields and try again.
          </p>
        )}
        {canEdit && <StateButton className="w-42" state={save.state} labels={{ idle: "Save changes", loading: "Saving…", success: "Saved" }} onClick={() => void save.run()} />}
      </SettingsCard>

      <SettingsCard title="Defaults for new courses">
        <div className="divide-y divide-border">
          <SettingRow title="Reminders on by default" text="Learners are reminded 7 days before and when overdue.">
            <Switch label="Reminders on by default" checked={f.defaults.remindersOn} disabled={!canEdit} onChange={(v) => set("defaults", { ...f.defaults, remindersOn: v })} />
          </SettingRow>
          <SettingRow title="Pass mark for quizzes" text="Admins can change it per course.">
            <select aria-label="Pass mark for quizzes" className="h-9 rounded-lg border border-border bg-background px-3 text-[13px] text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-70" value={f.defaults.quizPassMarkPct} disabled={!canEdit} onChange={(e) => set("defaults", { ...f.defaults, quizPassMarkPct: Number(e.target.value) })}>
              {[60, 70, 80, 90, 100].map((n) => (
                <option key={n} value={n}>
                  {n}%
                </option>
              ))}
            </select>
          </SettingRow>
        </div>
        <p className="text-xs text-muted-foreground">Defaults are saved with “Save changes” above.</p>
      </SettingsCard>
    </>
  );
}

export function AdminCompanySettings() {
  const { isAdmin } = useSettingsRole();
  const { data, failed, retry } = useSettingsDoc<CompanySettings>("/company");
  return (
    <SettingsBody data={data} failed={failed} retry={retry} what="Company settings">
      {data && <Form initial={data} canEdit={isAdmin} />}
    </SettingsBody>
  );
}
