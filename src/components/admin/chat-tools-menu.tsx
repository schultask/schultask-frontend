"use client";

import { Plus } from "lucide-react";
import { CHAT_TOOLS, type ChatToolId } from "@/lib/chat-tools";
import { InputGroupButton } from "@/components/ui/input-group";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";

// The chat's "+" button. It opens upward and lists the tools the company allows, each with an
// on/off switch. The switches are the only place that shows what is on.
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
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <InputGroupButton variant="outline" size="icon-sm" className="rounded-full" disabled={disabled} aria-label="Tools">
          <Plus />
        </InputGroupButton>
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
              <Switch checked={on} tabIndex={-1} aria-hidden className="pointer-events-none" />
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
