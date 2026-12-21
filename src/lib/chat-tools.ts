import { Globe, type LucideIcon } from "lucide-react";

// The tools an author can switch on from the chat's "+" menu. A new tool (a canvas that shows the
// course, live charts) is one more entry here, plus its backend id in chat-tools.ts. The menu, the
// request and the "on" chips are all driven by this list.
export type ChatToolId = "web_search";

export const CHAT_TOOLS: { id: ChatToolId; label: string; description: string; icon: LucideIcon }[] = [
  { id: "web_search", label: "Web search", description: "Look up current facts and sources. Only a few short search words are sent out.", icon: Globe },
];
