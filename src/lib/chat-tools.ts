import { Globe, type LucideIcon } from "lucide-react";

// The tools an author can switch on from the chat's "+" menu. A new tool (a canvas that shows the
// course, live charts) is one more entry here, plus its backend id in chat-tools.ts. The menu, the
// request and the tool-call rows are all driven by this list.
export type ChatToolId = "web_search";

export const CHAT_TOOLS: { id: ChatToolId; label: string; description: string; icon: LucideIcon }[] = [
  { id: "web_search", label: "Web search", description: "Look up current facts and sources. Only a few short search words are sent out.", icon: Globe },
];

// One tool call the AI made while answering. The server sends these with the reply.
export type ChatStep = {
  tool: "web_search" | "read_web_page";
  status: "done" | "blocked" | "failed";
  input: string;
  results: { title: string; url: string }[];
};

// What POST /ai/chat streams, one JSON event per line. A step ends the text written so far, because the
// AI went to a tool. done carries the final text after the guardrails, and replaces what was streamed.
export type ChatEvent =
  | { type: "step"; step: ChatStep }
  | { type: "delta"; text: string }
  | { type: "done"; reply: string; sources: { title: string; url: string }[] }
  | { type: "error"; message: string };
