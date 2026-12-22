"use client";

import { AlertCircle, Check, ChevronDown, FileText, Globe, ShieldAlert } from "lucide-react";
import type { ChatStep } from "@/lib/chat-tools";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

const ICON = { web_search: Globe, read_web_page: FileText } as const;

function title(step: ChatStep) {
  if (step.status === "blocked") return step.tool === "web_search" ? "Search refused by guardrails" : "Page refused by guardrails";
  if (step.tool === "web_search") return step.status === "failed" ? `Web search failed for \u201c${step.input}\u201d` : `Searched the web for \u201c${step.input}\u201d`;
  return step.status === "failed" ? `Could not read ${step.input}` : `Read ${step.input}`;
}

// One tool call in the transcript, in the shape of the shadcn AI Elements Tool pattern: a folded
// row with the tool, what it was asked and the outcome. Opening it lists the pages it found.
export function ChatToolCall({ step }: { step: ChatStep }) {
  const Icon = ICON[step.tool];
  const Status = step.status === "done" ? Check : step.status === "blocked" ? ShieldAlert : AlertCircle;
  const open = step.results.length > 0;
  return (
    <Collapsible className="w-fit max-w-full rounded-xl border border-border bg-card text-xs">
      <CollapsibleTrigger disabled={!open} className="group/tool flex w-full items-center gap-2 px-3 py-2 text-left text-muted-foreground outline-none enabled:hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 rounded-xl">
        <Icon className="size-3.5 shrink-0" aria-hidden />
        <span className="min-w-0 flex-1 truncate font-medium text-foreground">{title(step)}</span>
        <Status className={step.status === "done" ? "size-3.5 shrink-0 text-success" : "size-3.5 shrink-0 text-destructive"} aria-label={step.status === "done" ? "Done" : step.status === "blocked" ? "Blocked" : "Failed"} />
        {open && <ChevronDown className="size-3.5 shrink-0 transition-transform group-data-[state=open]/tool:rotate-180" aria-hidden />}
      </CollapsibleTrigger>
      {open && (
        <CollapsibleContent>
          <ul className="flex flex-col gap-1 border-t border-border px-3 py-2" aria-label="Pages found">
            {step.results.map((r) => (
              <li key={r.url} className="truncate">
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  {r.title || r.url}
                </a>
              </li>
            ))}
          </ul>
        </CollapsibleContent>
      )}
    </Collapsible>
  );
}
