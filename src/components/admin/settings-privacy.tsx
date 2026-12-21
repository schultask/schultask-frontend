"use client";

import { useCallback, useState } from "react";
import { Check, ExternalLink } from "lucide-react";
import type { AiDraftLogEntry, LeaderboardPolicy, PrivacySettings } from "@/types/proposed";
import { useAuth } from "@/lib/auth-context";
import { useFeedbackAction } from "@/lib/use-feedback-action";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StateButton } from "@/components/ui/state-button";
import { GuardrailsCard } from "./settings-guardrails";
import { cn } from "@/lib/utils";
import { dayLabel } from "./parts";
import { LoadState, SettingsBody, SettingRow, SettingsCard, Switch, useSettingsDoc, useSettingsRole } from "./settings-parts";
import { SelectField } from "@/components/ui/select-field";

// Figma "Admin · Settings · Data & privacy" (39:1319). The frame has its own left nav and page header; the
// other two settings screens use tabs, so this one uses the same tabs and keeps the save area as a row on top.
// The frame's nav entries are other pages (Company, Branding) or sections of this page (AI use, Leaderboard).

const POLICIES: { id: LeaderboardPolicy; title: string; text: string; badge?: string }[] = [
  { id: "full_names", title: "Full names", text: "Everyone in the company sees full names." },
  { id: "initials_only", title: "Initials only", text: "Others appear as initials, for example M.S." },
  { id: "opt_in", title: "Learners choose (opt-in)", text: "Names are hidden until a learner chooses to show theirs.", badge: "Recommended" },
];
const RETENTION = [12, 24, 36];

function LogList() {
  const { data, failed, retry } = useSettingsDoc<AiDraftLogEntry[]>("/company/ai-drafts-log");
  if (!data) return <LoadState failed={failed} retry={retry} what="The log" />;
  if (data.length === 0) return <p className="text-[13px] text-muted-foreground">No AI drafts yet.</p>;
  return (
    <ul className="divide-y divide-border">
      {data.map((e) => (
        <li key={e.id} className="flex flex-col gap-0.5 py-3">
          <p className="text-[13px] font-semibold text-foreground">{e.courseTitle}</p>
          <p className="text-xs text-muted-foreground">
            {dayLabel(e.createdAt)} · {e.createdBy} · {e.usedUploadedDocument ? "used an uploaded document" : "no uploaded document"}
          </p>
        </li>
      ))}
    </ul>
  );
}

function DraftsLog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-130 gap-4 p-6 sm:max-w-130">
        <DialogHeader className="text-left">
          <DialogTitle className="text-lg font-semibold">AI drafts log</DialogTitle>
          <DialogDescription>Which courses AI drafted, and who asked. Document contents are never listed.</DialogDescription>
        </DialogHeader>
        <LogList />
      </DialogContent>
    </Dialog>
  );
}

function Form({ initial, canEdit }: { initial: PrivacySettings; canEdit: boolean }) {
  const { authFetch } = useAuth();
  const [saved, setSaved] = useState(initial);
  const [f, setF] = useState(initial);
  const [logOpen, setLogOpen] = useState(false);
  const dirty = JSON.stringify(f) !== JSON.stringify(saved);
  const save = useFeedbackAction(
    useCallback(async () => {
      const { draftingEnabled, uploadedDocumentsAllowed, webSearchEnabled, guardrails } = f.ai;
      const clean = (lines: string[]) => lines.map((l) => l.trim()).filter(Boolean);
      const body = {
        retentionMonths: f.retentionMonths,
        ai: { draftingEnabled, uploadedDocumentsAllowed, webSearchEnabled, guardrails: { ...guardrails, blockedTerms: clean(guardrails.blockedTerms), blockedDomains: clean(guardrails.blockedDomains) } },
        imageSearch: { enabled: f.imageSearch.enabled },
        leaderboard: f.leaderboard,
      };
      await authFetch("/company/privacy", { method: "PATCH", body });
      setSaved(f);
    }, [authFetch, f]),
  );
  const months = RETENTION.includes(f.retentionMonths) ? RETENTION : [f.retentionMonths, ...RETENTION];
  const testMode = f.aiProvider.mode === "test";
  const lb = f.leaderboard;

  return (
    <div className="flex max-w-180 flex-col gap-6">
      <div className="flex items-center justify-end gap-4">
        {!canEdit ? (
          <p className="text-xs text-muted-foreground">Only admins can change these settings.</p>
        ) : save.state === "error" ? (
          <p role="alert" className="text-xs text-destructive">
            Couldn’t save. Try again.
          </p>
        ) : (
          <p role="status" className={cn("flex items-center gap-1.5 text-xs font-medium", dirty ? "text-muted-foreground" : "text-success")}>
            {!dirty && <Check className="size-3.5" aria-hidden />} {dirty ? "Unsaved changes" : "All changes saved"}
          </p>
        )}
        {canEdit && <StateButton className="w-40" state={save.state} disabled={!dirty && save.state === "idle"} labels={{ idle: "Save changes", loading: "Saving…", success: "Saved" }} onClick={() => void save.run()} />}
      </div>

      <SettingsCard title="Hosting & processors" subtitle="Where your data is stored and who processes it.">
        <SettingRow title="Storage region" text="All learner data stays in this region.">
          <span className="inline-flex h-6 items-center rounded-full bg-success px-3 text-xs font-semibold text-primary-foreground">{f.hosting.region}</span>
        </SettingRow>
        <div className="-mt-4 border-t border-border" />
        <SettingRow title="AI provider" text="Used only when you generate a course draft.">
          <span className={cn("inline-flex h-6 items-center rounded-full px-3 text-xs font-semibold text-primary-foreground", testMode ? "bg-warning" : "bg-success")}>{testMode ? "Test mode" : "EU-hosted"}</span>
        </SettingRow>
        {testMode && <p className="text-[13px] text-muted-foreground">Test mode uses a development AI service. Before launch this switches to an EU-hosted AI service.</p>}
        <ul className="flex flex-col gap-1 border-t border-border pt-3 text-xs text-muted-foreground">
          {f.hosting.processors.map((p) => (
            <li key={p.name}>
              <span className="font-medium text-foreground">{p.name}</span> · {p.purpose} · {p.region}
            </li>
          ))}
        </ul>
      </SettingsCard>

      <SettingsCard title="Data retention" subtitle="How long learner results are kept before they are anonymised.">
        <SelectField aria-label="Data retention" value={f.retentionMonths} disabled={!canEdit} onChange={(v) => setF({ ...f, retentionMonths: Number(v) })} options={months.map((m) => ({ value: m, label: `${m} months` }))} />
      </SettingsCard>

      <SettingsCard title="AI use" subtitle="Control what AI may do with your content.">
        <div className="divide-y divide-border">
          <SettingRow title="Allow AI course drafting" text="Admins can create drafts with AI Course Studio.">
            <Switch label="Allow AI course drafting" checked={f.ai.draftingEnabled} disabled={!canEdit} onChange={(v) => setF({ ...f, ai: { ...f.ai, draftingEnabled: v } })} />
          </SettingRow>
          <SettingRow title="Allow uploaded documents as source" text="Uploaded files are used once and not stored by the AI service.">
            <Switch label="Allow uploaded documents as source" checked={f.ai.uploadedDocumentsAllowed} disabled={!canEdit} onChange={(v) => setF({ ...f, ai: { ...f.ai, uploadedDocumentsAllowed: v } })} />
          </SettingRow>
          <SettingRow
            title="Allow web search in AI chat"
            text={
              f.ai.webSearchAvailable
                ? "The AI chat can search the web when the author asks it to. Only short search words leave our servers. No names or documents are sent."
                : "Not set up on this server."
            }
          >
            <Switch label="Allow web search in AI chat" checked={f.ai.webSearchEnabled} disabled={!canEdit || !f.ai.webSearchAvailable} onChange={(v) => setF({ ...f, ai: { ...f.ai, webSearchEnabled: v } })} />
          </SettingRow>
          <SettingRow
            title="Allow picture search in the editor"
            text={
              f.imageSearch.available
                ? "Authors can search free pictures from Pixabay. Only the search words leave our servers. A chosen picture is saved on our servers, so learners never load it from Pixabay."
                : "Not set up on this server."
            }
          >
            <Switch label="Allow picture search in the editor" checked={f.imageSearch.enabled} disabled={!canEdit || !f.imageSearch.available} onChange={(v) => setF({ ...f, imageSearch: { ...f.imageSearch, enabled: v } })} />
          </SettingRow>
        </div>
        <button type="button" onClick={() => setLogOpen(true)} className="flex w-fit items-center gap-1.5 rounded text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50">
          View AI drafts log <ExternalLink className="size-3.5" aria-hidden />
        </button>
      </SettingsCard>

      <GuardrailsCard value={f.ai.guardrails} canEdit={canEdit} onChange={(guardrails) => setF({ ...f, ai: { ...f.ai, guardrails } })} />

      <SettingsCard title="Leaderboard" subtitle="Decide who sees whose name.">
        <SettingRow title="Show leaderboard to learners">
          <Switch label="Show leaderboard to learners" checked={lb.enabled} disabled={!canEdit} onChange={(v) => setF({ ...f, leaderboard: { ...lb, enabled: v } })} />
        </SettingRow>
        <div role="radiogroup" aria-label="Who sees names" className="flex flex-col gap-3 border-t border-border pt-4">
          {POLICIES.map((p) => (
            <label key={p.id} className={cn("flex items-start gap-3 has-focus-visible:rounded has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50", !canEdit || !lb.enabled ? "opacity-60" : "cursor-pointer")}>
              <input type="radio" name="policy" className="sr-only" checked={lb.policy === p.id} disabled={!canEdit || !lb.enabled} onChange={() => setF({ ...f, leaderboard: { ...lb, policy: p.id } })} />
              <span aria-hidden className={cn("mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-full border", lb.policy === p.id ? "border-primary" : "border-input")}>
                {lb.policy === p.id && <span className="size-2 rounded-full bg-primary" />}
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                  {p.title}
                  {p.badge && <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">{p.badge}</span>}
                </span>
                <span className="text-[13px] text-muted-foreground">{p.text}</span>
              </span>
            </label>
          ))}
        </div>
      </SettingsCard>
      <DraftsLog open={logOpen} onOpenChange={setLogOpen} />
    </div>
  );
}

export function AdminPrivacy() {
  const { isAdmin } = useSettingsRole();
  const { data, failed, retry } = useSettingsDoc<PrivacySettings>("/company/privacy");
  return (
    <SettingsBody data={data} failed={failed} retry={retry} what="Privacy settings">
      {data && <Form initial={data} canEdit={isAdmin} />}
    </SettingsBody>
  );
}
