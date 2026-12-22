"use client";

import type { AiGuardrailLogEntry } from "@/types/proposed";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SettingsBody, SettingsCard, useSettingsDoc } from "./settings-parts";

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

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

function LogTable({ rows }: { rows: AiGuardrailLogEntry[] }) {
  if (rows.length === 0) return <p className="text-[13px] text-muted-foreground">Nothing has been blocked yet.</p>;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Time</TableHead>
          <TableHead>Person</TableHead>
          <TableHead>Tool</TableHead>
          <TableHead>Rule</TableHead>
          <TableHead>Detail</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell className="whitespace-nowrap text-muted-foreground">{when(row.createdAt)}</TableCell>
            <TableCell className="whitespace-nowrap font-medium text-foreground">{row.user}</TableCell>
            <TableCell className="whitespace-nowrap">{TOOL_LABEL[row.tool] ?? row.tool}</TableCell>
            <TableCell>{RULE_LABEL[row.rule] ?? row.rule}</TableCell>
            <TableCell className="max-w-64 truncate text-muted-foreground" title={row.detail}>
              {row.detail || "None"}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

// Its own Settings tab: what the AI chat's guardrails blocked, and who was chatting.
export function AdminGuardrailLog() {
  const { data, failed, retry } = useSettingsDoc<AiGuardrailLogEntry[]>("/company/ai-guardrail-log");
  return (
    <SettingsBody data={data} failed={failed} retry={retry} what="The guardrail log">
      {data && (
        <SettingsCard title="AI guardrail log" subtitle="What the guardrails blocked in the AI chat, and who was chatting. Personal data that was blocked is never stored. Shows the latest 200 entries.">
          <LogTable rows={data} />
        </SettingsCard>
      )}
    </SettingsBody>
  );
}
