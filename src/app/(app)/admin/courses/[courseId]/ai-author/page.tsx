"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowUp, Check, ChevronDown, Copy, Globe, Paperclip, Sparkles } from "lucide-react";
import type { ChatEvent, ChatStep, ChatToolId } from "@/lib/chat-tools";
import { ChatToolCall } from "@/components/admin/chat-tool-call";
import { ChatToolsMenu } from "@/components/admin/chat-tools-menu";
import type { Course } from "@/types/shared";
import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { CourseBlocked } from "@/components/admin/course-lock";
import { useAiOutlineJob } from "@/lib/use-ai-outline-job";
import { RequireAuth } from "@/components/require-auth";
import { BuilderHeaderBar } from "@/components/builder-header-bar";
import { BuilderBreadcrumb } from "@/components/builder-breadcrumb";
import { Button } from "@/components/ui/button";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from "@/components/ui/input-group";
import { Message, MessageAvatar, MessageContent, MessageFooter, MessageHeader } from "@/components/ui/message";
import { MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport } from "@/components/ui/message-scroller";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  // Web pages the answer used. Only addresses the server really found, never ones the AI wrote.
  sources?: { title: string; url: string }[];
  // The tool calls the AI made for this answer, oldest first.
  steps?: ChatStep[];
  // True while the reply is still arriving.
  streaming?: boolean;
  // Real send/receive time, set only when a message is actually sent or
  // replied to — the static opening line below has none, since it never
  // "arrived" at any particular moment.
  timestamp?: string;
};

const OPENING_MESSAGE: ChatMessage = {
  id: "opening",
  role: "assistant",
  content:
    "Tell me about the course you want to build: who it's for, what it should cover, and anything " +
    "you already have written up. You can attach a text file too. When I have enough, I'll say so and " +
    "you can generate the course.",
};

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="ghost"
      size="xs"
      aria-label="Copy message"
      className="text-muted-foreground"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? <Check /> : <Copy />}
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}

// The pages a web-search answer used, folded away until asked for.
function Sources({ sources }: { sources: NonNullable<ChatMessage["sources"]> }) {
  return (
    <Collapsible className="px-3 text-xs text-muted-foreground">
      <CollapsibleTrigger className="group/sources flex items-center gap-1 font-medium outline-none hover:text-foreground focus-visible:underline">
        <Globe className="size-3" aria-hidden />
        Used {sources.length} {sources.length === 1 ? "source" : "sources"}
        <ChevronDown className="size-3 transition-transform group-data-[state=open]/sources:rotate-180" aria-hidden />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="mt-1.5 flex flex-col gap-1" aria-label="Sources">
          {sources.map((source) => (
            <li key={source.url} className="truncate">
              <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                {source.title || source.url}
              </a>
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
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
  const { authFetch, authStream } = useAuth();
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

  useEffect(() => {
    authFetch<Course>(`/courses/${courseId}`).then(setCourse).catch(() => {});
  }, [authFetch, courseId]);

  useEffect(() => {
    authFetch<{ tools: ChatToolId[] }>("/ai/capabilities")
      .then((c) => setAvailableTools(c.tools))
      .catch(() => {});
  }, [authFetch]);

  async function sendMessage(content: string) {
    if (!content.trim() || sending) return;
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      timestamp: formatTime(new Date()),
    };
    const next = [...messages, userMessage];
    const replyId = crypto.randomUUID();
    const patchReply = (patch: (m: ChatMessage) => ChatMessage) => setMessages((all) => all.map((m) => (m.id === replyId ? patch(m) : m)));
    setMessages([...next, { id: replyId, role: "assistant", content: "", steps: [], streaming: true }]);
    setInput("");
    setSending(true);
    setChatError(null);
    let failed: string | null = null;
    try {
      await authStream<ChatEvent>("/ai/chat", {
        body: { messages: next.map(({ role, content }) => ({ role, content })), tools: availableTools.filter((id) => enabledTools.has(id)) },
        onEvent: (event) => {
          // A step ends the text so far: the AI went to a tool, and the answer comes after it.
          if (event.type === "step") patchReply((m) => ({ ...m, content: "", steps: [...(m.steps ?? []), event.step] }));
          else if (event.type === "delta") patchReply((m) => ({ ...m, content: m.content + event.text }));
          else if (event.type === "done") patchReply((m) => ({ ...m, content: event.reply, sources: event.sources, streaming: false, timestamp: formatTime(new Date()) }));
          else failed = event.message;
        },
      });
    } catch {
      failed = "Couldn't reach the AI. Try again.";
    } finally {
      setSending(false);
    }
    if (failed) {
      setChatError(failed);
      // Keep what arrived, drop an empty reply.
      setMessages((all) => all.flatMap((m) => (m.id !== replyId ? [m] : m.content || m.steps?.length ? [{ ...m, streaming: false }] : [])));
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

  if (course && (course.status !== "draft" || course.learnerStartedAt)) return <CourseBlocked course={course} />;

  return (
      <div className="flex min-h-0 flex-1 flex-col">
        <BuilderHeaderBar>
          <BuilderBreadcrumb trail={[{ label: course?.title ?? "…", href: `/admin/courses/${courseId}` }, { label: "AI author chat" }]} />
        </BuilderHeaderBar>

        <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col overflow-hidden px-6 py-6">
          <MessageScrollerProvider autoScroll>
            <MessageScroller className="min-h-0 flex-1">
              <MessageScrollerViewport>
                <MessageScrollerContent className="pb-4">
                  {messages.map((message) => {
                    const isUser = message.role === "user";
                    return (
                      <MessageScrollerItem key={message.id} messageId={message.id} scrollAnchor={isUser}>
                        <Message align={isUser ? "end" : "start"}>
                          {!isUser && (
                            <MessageAvatar className="size-8 self-start bg-primary/10 text-primary group-has-data-[slot=message-footer]/message:translate-y-0">
                              <Sparkles className="size-4" strokeWidth={1.75} />
                            </MessageAvatar>
                          )}
                          <MessageContent>
                            <MessageHeader className="gap-2 group-data-[align=end]/message:justify-end">
                              <span className="text-sm font-semibold text-foreground">{isUser ? "You" : "Schultask AI"}</span>
                              {message.timestamp && <span>{message.timestamp}</span>}
                            </MessageHeader>
                            {message.steps?.map((step, i) => <ChatToolCall key={i} step={step} />)}
                            {message.content ? (
                              <Bubble align={isUser ? "end" : "start"} variant={isUser ? "default" : "muted"}>
                                <BubbleContent className="rounded-2xl text-sm whitespace-pre-wrap">{message.content}</BubbleContent>
                              </Bubble>
                            ) : (
                              message.streaming && (
                                <p className="px-3 text-xs text-muted-foreground" role="status">
                                  {message.steps?.length ? "Writing the answer…" : "Thinking…"}
                                </p>
                              )
                            )}
                            {message.sources && message.sources.length > 0 && <Sources sources={message.sources} />}
                            {!isUser && message.id !== "opening" && !message.streaming && message.content && (
                              <MessageFooter className="opacity-0 transition-opacity group-hover/message:opacity-100 focus-within:opacity-100">
                                <CopyButton text={message.content} />
                              </MessageFooter>
                            )}
                          </MessageContent>
                        </Message>
                      </MessageScrollerItem>
                    );
                  })}
                </MessageScrollerContent>
              </MessageScrollerViewport>
              <MessageScrollerButton className="left-1/2 right-auto size-8 rounded-full border border-border bg-card shadow-sm" />
            </MessageScroller>
          </MessageScrollerProvider>

          {chatError && <p className="mb-2 text-sm text-destructive">{chatError}</p>}
          {outlineJob.error && <p className="mb-2 text-sm text-destructive">{outlineJob.error}</p>}

          <div className="flex flex-col items-center gap-2 pt-4">
            <form
              className="w-full"
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
            >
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
              <InputGroup className="rounded-2xl bg-card">
                <InputGroupTextarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      e.currentTarget.form?.requestSubmit();
                    }
                  }}
                  disabled={sending}
                  rows={1}
                  aria-label="Message"
                  placeholder="Describe your course, or answer the question above…"
                  className="max-h-40 min-h-12 px-4 py-3"
                />
                <InputGroupAddon align="block-end">
                  <InputGroupButton
                    variant="outline"
                    size="icon-sm"
                    className="rounded-full"
                    disabled={sending}
                    aria-label="Attach a text file"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Paperclip />
                  </InputGroupButton>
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
                  <InputGroupButton
                    type="submit"
                    variant="default"
                    size="icon-sm"
                    className="ml-auto rounded-full"
                    disabled={sending || !input.trim()}
                    aria-label="Send message"
                  >
                    <ArrowUp />
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
            </form>
            <p className="text-center text-xs text-muted-foreground">
              Attachments are read as plain text (.txt/.md). AI can make mistakes. Review before publishing.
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
