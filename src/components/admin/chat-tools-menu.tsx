"use client";

import { Plus, X } from "lucide-react";
import { CHAT_TOOLS, type ChatToolId } from "@/lib/chat-tools";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

function SwitchLook({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={cn("flex h-5.5 w-9.5 shrink-0 items-center rounded-full p-0.5 transition-colors", on ? "justify-end bg-primary" : "justify-start bg-input")}>
      <span className="size-4.5 rounded-full bg-background shadow-sm" />
    </span>
  );
}

// The chat's "+" button. It opens upward and lists the tools the company allows, each with an
// on/off switch. Tools that are on also show as small chips beside the button.
export function ChatToolsMenu({
  available,
  enabled,
  onToggle,
  disabled,
}: {
  available: ChatToolId[];
  enabled: ReadonlySet<ChatToolId>;
  onToggle: (id: ChatToolId) => void;
  disabled?: boolean;
}) {
  const tools = CHAT_TOOLS.filter((t) => available.includes(t.id));
  if (tools.length === 0) return null;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon" className="shrink-0 rounded-full" disabled={disabled} aria-label="Tools">
            <Plus />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" sideOffset={8} className="w-80">
          <DropdownMenuLabel>Tools</DropdownMenuLabel>
          {tools.map((tool) => {
            const on = enabled.has(tool.id);
            const Icon = tool.icon;
            return (
              <DropdownMenuItem
                key={tool.id}
                role="menuitemcheckbox"
                aria-checked={on}
                className="items-start gap-3 py-2.5"
                onSelect={(event) => {
                  event.preventDefault(); // keep the menu open so the switch is seen changing
                  onToggle(tool.id);
                }}
              >
                <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm font-medium text-foreground">{tool.label}</span>
                  <span className="text-xs text-muted-foreground">{tool.description}</span>
                </span>
                <SwitchLook on={on} />
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
      {tools
        .filter((t) => enabled.has(t.id))
        .map((tool) => (
          <button
            key={tool.id}
            type="button"
            disabled={disabled}
            onClick={() => onToggle(tool.id)}
            aria-label={`Turn off ${tool.label}`}
            className="flex shrink-0 items-center gap-1 rounded-full bg-primary-tint px-2.5 py-1 text-xs font-medium text-primary outline-none hover:bg-primary-tint/70 focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <tool.icon className="size-3.5" aria-hidden />
            {tool.label}
            <X className="size-3" aria-hidden />
          </button>
        ))}
    </>
  );
}
