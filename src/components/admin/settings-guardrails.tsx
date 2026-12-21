"use client";

import type { AiGuardrails } from "@/types/proposed";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { SettingRow, SettingsCard, Switch, fieldCls } from "./settings-parts";

const ALWAYS_ON = [
  "Only https pages that a search returned can be read. Internal and private addresses are refused.",
  "Search results and pages are handed to the AI as data. They cannot give it instructions.",
  "Every call has a time limit and a size limit. A failing search service is paused for a minute.",
  "Each search counts against your monthly AI limit.",
];

const lines = (text: string) => text.split("\n");

export function GuardrailsCard({ value, canEdit, onChange }: { value: AiGuardrails; canEdit: boolean; onChange: (next: AiGuardrails) => void }) {
  const set = (patch: Partial<AiGuardrails>) => onChange({ ...value, ...patch });
  return (
    <SettingsCard title="AI guardrails" subtitle="Rules that protect your data when the AI chat uses tools such as web search.">
      <div className="divide-y divide-border">
        <SettingRow title="Block personal data in searches" text="Search words with emails, numbers, secrets or web addresses are refused before they leave.">
          <Switch label="Block personal data in searches" checked={value.personalData} disabled={!canEdit} onChange={(v) => set({ personalData: v })} />
        </SettingRow>
        <SettingRow title="Block hidden instructions" text="Search results and pages that try to steer the AI are dropped.">
          <Switch label="Block hidden instructions" checked={value.injection} disabled={!canEdit} onChange={(v) => set({ injection: v })} />
        </SettingRow>
        <SettingRow title="Remove invented links" text="Links in an answer that no search returned are replaced.">
          <Switch label="Remove invented links" checked={value.unknownLinks} disabled={!canEdit} onChange={(v) => set({ unknownLinks: v })} />
        </SettingRow>
        <SettingRow title="Searches per chat message" text="The most searches the AI may run for one message.">
          <select aria-label="Searches per chat message" className={cn(fieldCls, "w-24")} value={value.maxSearches} disabled={!canEdit} onChange={(e) => set({ maxSearches: Number(e.target.value) })}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </SettingRow>
        <SettingRow title="Page reads per chat message" text="The most pages the AI may open for one message. 0 turns page reading off.">
          <select aria-label="Page reads per chat message" className={cn(fieldCls, "w-24")} value={value.maxPageReads} disabled={!canEdit} onChange={(e) => set({ maxPageReads: Number(e.target.value) })}>
            {[0, 1, 2, 3].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </SettingRow>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="blocked-terms" className="text-[13px] font-semibold text-foreground">
          Blocked words
        </label>
        <Textarea id="blocked-terms" rows={3} disabled={!canEdit} placeholder="One per line, for example a project or customer name" value={value.blockedTerms.join("\n")} onChange={(e) => set({ blockedTerms: lines(e.target.value) })} />
        <p className="text-xs text-muted-foreground">Searches that contain one of these words are refused.</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="blocked-domains" className="text-[13px] font-semibold text-foreground">
          Blocked websites
        </label>
        <Textarea id="blocked-domains" rows={3} disabled={!canEdit} placeholder="One per line, for example example.com" value={value.blockedDomains.join("\n")} onChange={(e) => set({ blockedDomains: lines(e.target.value) })} />
        <p className="text-xs text-muted-foreground">Results from these websites, and their subdomains, are hidden and never opened.</p>
      </div>

      <div className="rounded-lg bg-secondary px-4 py-3">
        <p className="text-[13px] font-semibold text-foreground">Always on</p>
        <ul className="mt-1 list-disc pl-4 text-xs text-muted-foreground">
          {ALWAYS_ON.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      </div>
    </SettingsCard>
  );
}
