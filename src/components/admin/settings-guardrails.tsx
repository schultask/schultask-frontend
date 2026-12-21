"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import type { AiGuardrailLogEntry, AiGuardrails } from "@/types/proposed";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { LoadState, SettingRow, SettingsCard, Switch, fieldCls, useSettingsDoc } from "./settings-parts";

const RULE_LABEL: Record<string, string> = {
  email: "Email address in search words",
  web_address: "Web address in search words",
  iban: "IBAN in search words",
  phone_number: "Phone or account number in search words",
  secret: "Secret or key in search words",
  blocked_term: "Blocked word in search words",
  query_length: "Search words too short or too long",
  page_address_unsafe: "Unsafe page address",
  page_not_from_search: "Page the search did not return",
  blocked_domain: "Blocked website",
  injection_in_result: "Search result tried to give instructions",
  injection_in_page: "Page tried to give instructions",
  unknown_link_removed: "Link the AI invented was removed",
  usage_limit: "Monthly AI limit reached",
  provider_error: "Search service did not answer",
};
const TOOL_LABEL: Record<AiGuardrailLogEntry["tool"], string> = { web_search: "Web search", read_web_page: "Page reading", reply: "Reply" };

const ALWAYS_ON = [
  "Only https pages that a search returned can be read. Internal and private addresses are refused.",
  "Search results and pages are handed to the AI as data. They cannot give it instructions.",
  "Every call has a time limit and a size limit. A failing search service is paused for a minute.",
  "Each search counts against your monthly AI limit.",
];

function LogList() {
  const { data, failed, retry } = useSettingsDoc<AiGuardrailLogEntry[]>("/company/ai-guardrail-log");
  if (!data) return <LoadState failed={failed} retry={retry} what="The log" />;
  if (data.length === 0) return <p className="text-[13px] text-muted-foreground">Nothing has been blocked yet.</p>;
  return (
    <ul className="max-h-[60vh] divide-y divide-border overflow-y-auto">
      {data.map((e) => (
        <li key={e.id} className="flex flex-col gap-0.5 py-3">
          <p className="text-[13px] font-semibold text-foreground">{RULE_LABEL[e.rule] ?? e.rule}</p>
          <p className="text-xs text-muted-foreground">
            {new Date(e.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })} · {e.user} · {TOOL_LABEL[e.tool] ?? e.tool}
          </p>
          {e.detail && <p className="text-xs text-muted-foreground">{e.detail}</p>}
        </li>
      ))}
    </ul>
  );
}

function BlockedLog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-150 gap-4 p-6 sm:max-w-150">
        <DialogHeader className="text-left">
          <DialogTitle className="text-lg font-semibold">AI guardrail log</DialogTitle>
          <DialogDescription>What the guardrails blocked in the AI chat, and who was chatting. Personal data that was blocked is never stored.</DialogDescription>
        </DialogHeader>
        <LogList />
      </DialogContent>
    </Dialog>
  );
}

const lines = (text: string) => text.split("\n");

export function GuardrailsCard({ value, canEdit, onChange }: { value: AiGuardrails; canEdit: boolean; onChange: (next: AiGuardrails) => void }) {
  const [logOpen, setLogOpen] = useState(false);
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
          <select aria-label="Searches per chat message" className={`${fieldCls} w-24`} value={value.maxSearches} disabled={!canEdit} onChange={(e) => set({ maxSearches: Number(e.target.value) })}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </SettingRow>
        <SettingRow title="Page reads per chat message" text="The most pages the AI may open for one message. 0 turns page reading off.">
          <select aria-label="Page reads per chat message" className={`${fieldCls} w-24`} value={value.maxPageReads} disabled={!canEdit} onChange={(e) => set({ maxPageReads: Number(e.target.value) })}>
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

      <button type="button" onClick={() => setLogOpen(true)} className="flex w-fit items-center gap-1.5 rounded text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50">
        View guardrail log <ExternalLink className="size-3.5" aria-hidden />
      </button>
      <BlockedLog open={logOpen} onOpenChange={setLogOpen} />
    </SettingsCard>
  );
}
