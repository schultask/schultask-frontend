"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowUp, Check, Copy, Globe, Paperclip, Sparkles } from "lucide-react";
import type { ChatToolId } from "@/lib/chat-tools";
import { ChatToolsMenu } from "@/components/admin/chat-tools-menu";
import type { Course } from "@/types/shared";
import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { useAiOutlineJob } from "@/lib/use-ai-outline-job";
import { cn } from "@/lib/utils";
import { RequireAuth } from "@/components/require-auth";
import { BuilderHeaderBar } from "@/components/builder-header-bar";
import { BuilderBreadcrumb } from "@/components/builder-breadcrumb";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  // Web pages the answer used. Only addresses the server really found, never ones the AI wrote.
  sources?: { title: string; url: string }[];
  // Real send/receive time, set only when a message is actually sent or
  // replied to — the static opening line below has none, since it never
  // "arrived" at any particular moment.
  timestamp?: string;
};

const OPENING_MESSAGE: ChatMessage = {
  id: "opening",
  role: "assistant",
  content:
    "Tell me about the course you want to build — who it's for, what it should cover, and anything " +
    "you already have written up. You can attach a text file too. When I have enough, I'll say so and " +
    "you can generate the course.",
};

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function ChatAvatar({ role, userName }: { role: ChatMessage["role"]; userName: string }) {
  if (role === "assistant") {
    return (
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Sparkles className="size-5" strokeWidth={1.75} />
      </div>
    );
  }
  return (
    <Avatar size="lg" className="size-10 shrink-0">
      <AvatarFallback className="bg-secondary font-medium text-secondary-foreground">
        {userName
          .trim()
          .split(/\s+/)
          .map((p) => p[0])
          .slice(0, 2)
          .join("")
          .toUpperCase() || "?"}
      </AvatarFallback>
    </Avatar>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label="Copy message"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
    >
      {copied ? <Check className="size-3.5" strokeWidth={2} /> : <Copy className="size-3.5" strokeWidth={1.75} />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

// The full transcript is sent to /ai/chat on every turn (see
// AiController.chat — stateless on purpose) and, on "Generate", reused as
// the generation prompt via the same /ai/generate-outline job the builder's
// AI Generator card uses. No conversation persistence — same session-local
// pattern the rest of this codebase already uses for things with no
// backing table yet.
//
// Visual layout follows the referenced Figma chat-app design (single-column
// avatar/name/timestamp per turn, pill-shaped input bar) — its chat-history
// sidebar, model picker, theme toggle, voice input, and per-message
// speaker/regenerate/thumbs-down controls are deliberately not carried
// over: this page has exactly one session-local conversation (no history to
// list), one model, and no text-to-speech/feedback/regeneration backing
// them. Copy is the one message action that's real here, so it's the one
// kept.
function AiAuthorContent({ courseId }: { courseId: string }) {
  const { authFetch, user } = useAuth();
  const router = useRouter();
  const outlineJob = useAiOutlineJob();

  const [course, setCourse] = useState<Course | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([OPENING_MESSAGE]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [availableTools, setAvailableTools] = useState<ChatToolId[]>([]);
  const [enabledTools, setEnabledTools] = useState<ReadonlySet<ChatToolId>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    authFetch<Course>(`/courses/${courseId}`).then(setCourse).catch(() => {});
  }, [authFetch, courseId]);

  useEffect(() => {
    authFetch<{ tools: ChatToolId[] }>("/ai/capabilities")
      .then((c) => setAvailableTools(c.tools))
      .catch(() => {});
  }, [authFetch]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  async function sendMessage(content: string) {
    if (!content.trim() || sending) return;
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      timestamp: formatTime(new Date()),
    };
    const next = [...messages, userMessage];
    setMessages(next);
    setInput("");
    setSending(true);
    setChatError(null);
    try {
      const { reply, sources } = await authFetch<{ reply: string; sources: ChatMessage["sources"] }>("/ai/chat", {
        method: "POST",
        body: { messages: next.map(({ role, content }) => ({ role, content })), tools: availableTools.filter((id) => enabledTools.has(id)) },
      });
      setMessages([
        ...next,
        { id: crypto.randomUUID(), role: "assistant", content: reply, sources, timestamp: formatTime(new Date()) },
      ]);
    } catch {
      setChatError("Couldn't reach the AI. Try again.");
    } finally {
      setSending(false);
    }
  }

  function handleFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      void sendMessage(`Attached file "${file.name}":\n\n${text}`);
    };
    reader.readAsText(file);
  }

  const canGenerate = messages.some((m) => m.role === "user") && !sending && !outlineJob.generating;

  function handleGenerate() {
    const transcript = messages.map((m) => `${m.role === "user" ? "Expert" : "AI"}: ${m.content}`).join("\n\n");
    outlineJob.generate(courseId, { description: transcript }, () => router.push(`/admin/courses/${courseId}`));
  }

  return (
      <div className="flex min-h-0 flex-1 flex-col">
        <BuilderHeaderBar>
          <BuilderBreadcrumb trail={[{ label: course?.title ?? "…", href: `/admin/courses/${courseId}` }, { label: "AI Authoring" }]} />
        </BuilderHeaderBar>

        <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col overflow-hidden px-6 py-6">
          <div ref={scrollRef} className="min-h-0 flex-1 space-y-6 overflow-y-auto pb-4">
            {messages.map((message) => {
              const isUser = message.role === "user";
              return (
                <div
                  key={message.id}
                  className={cn("group/message flex items-start gap-3", isUser && "flex-row-reverse")}
                >
                  <ChatAvatar role={message.role} userName={user?.name ?? "You"} />
                  <div className={cn("flex min-w-0 flex-1 flex-col gap-1", isUser && "items-end")}>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">{isUser ? "You" : "Schultask AI"}</span>
                      {message.timestamp && (
                        <span className="text-xs text-muted-foreground">{message.timestamp}</span>
                      )}
                    </div>
                    <div
                      className={cn(
                        "w-fit max-w-full rounded-3xl px-4 py-3",
                        isUser ? "bg-primary text-primary-foreground" : "bg-muted",
                      )}
                    >
                      <p className={cn("text-sm whitespace-pre-wrap", !isUser && "text-foreground/90")}>
                        {message.content}
                      </p>
                    </div>
                    {message.sources && message.sources.length > 0 && (
                      <ul className="flex max-w-full flex-col gap-0.5 text-xs text-muted-foreground" aria-label="Sources">
                        {message.sources.map((source) => (
                          <li key={source.url} className="truncate">
                            <Globe className="mr-1 inline size-3" aria-hidden />
                            <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                              {source.title || source.url}
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                    {message.role === "assistant" && message.id !== "opening" && (
                      <div className="opacity-0 transition-opacity group-hover/message:opacity-100">
                        <CopyButton text={message.content} />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {sending && (
              <div className="flex items-start gap-3">
                <ChatAvatar role="assistant" userName={user?.name ?? "You"} />
                <p className="pt-2 text-xs text-muted-foreground">Thinking…</p>
              </div>
            )}
          </div>

          {chatError && <p className="mb-2 text-sm text-destructive">{chatError}</p>}
          {outlineJob.error && <p className="mb-2 text-sm text-destructive">{outlineJob.error}</p>}

          <div className="flex flex-col items-center gap-2 pt-4">
            <div className="flex w-full items-end gap-2 rounded-3xl border border-border bg-card p-2 shadow-sm">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,text/plain,text/markdown"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                  e.target.value = "";
                }}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0 rounded-full"
                disabled={sending}
                aria-label="Attach a text file"
                onClick={() => fileInputRef.current?.click()}
              >
                <Paperclip />
              </Button>
              <ChatToolsMenu
                available={availableTools}
                enabled={enabledTools}
                disabled={sending}
                onToggle={(id) =>
                  setEnabledTools((current) => {
                    const next = new Set(current);
                    if (!next.delete(id)) next.add(id);
                    return next;
                  })
                }
              />
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void sendMessage(input);
                  }
                }}
                disabled={sending}
                rows={1}
                placeholder="Describe your course, or answer the question above…"
                className="max-h-40 min-h-9 flex-1 resize-none border-none py-1.5 shadow-none focus-visible:ring-0 dark:bg-transparent"
              />
              <Button
                type="button"
                size="icon"
                className="shrink-0 rounded-full"
                disabled={sending || !input.trim()}
                onClick={() => sendMessage(input)}
                aria-label="Send message"
              >
                <ArrowUp />
              </Button>
            </div>
            <p className="text-center text-xs text-muted-foreground">
              {enabledTools.has("web_search")
                ? "Web search is on, and the AI uses it only when it needs to. Only a few short search words are sent out, never your names or documents. Check the sources."
                : "Attachments are read as plain text (.txt/.md). AI can make mistakes — review before publishing."}
            </p>

            <Button disabled={!canGenerate} onClick={handleGenerate} className="mt-1 self-end rounded-full">
              <Sparkles />
              {outlineJob.generating ? "Generating course…" : "Generate course from this conversation"}
            </Button>
          </div>
        </div>
      </div>
  );
}

function NoAccess() {
  return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-sm font-medium text-foreground">This page is for admins and managers</p>
        <Link href="/courses" className="text-sm text-primary hover:underline">
          Go to my courses
        </Link>
      </div>
  );
}

export default function AiAuthorPage() {
  const { courseId } = useParams<{ courseId: string }>();
  return (
    <RequireAuth>
      <RoleGate courseId={courseId} />
    </RequireAuth>
  );
}

function RoleGate({ courseId }: { courseId: string }) {
  const { user } = useAuth();
  return isManagerOrAdmin(user) ? <AiAuthorContent courseId={courseId} /> : <NoAccess />;
}
