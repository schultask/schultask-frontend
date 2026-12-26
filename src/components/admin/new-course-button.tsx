"use client";

import { useState } from "react";
import Link from "next/link";
import { PencilLine, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const WAYS = [
  {
    id: "manual",
    label: "Write it myself",
    icon: PencilLine,
    href: "/admin/courses/new",
    text: "You build the course in the editor, step by step. Use this when you already have the content.",
    points: ["Give the course a title", "Add modules and lessons", "Add text, video, files and quizzes", "Publish when you are ready"],
    action: "Start writing",
  },
  {
    id: "ai",
    label: "AI author",
    icon: Sparkles,
    href: "/admin/studio",
    text: "The AI writes a first draft for you. Use this when you have a topic or a policy document, but no course yet.",
    points: ["Describe the topic or attach your documents", "The AI drafts modules, lessons and a quiz", "You check and change everything", "Nothing goes live until you publish"],
    action: "Open AI author",
  },
] as const;

// The one way to start a course: pick who writes it, after reading what each choice means.
export function NewCourseButton({ className }: { className?: string }) {
  const [selected, setSelected] = useState<(typeof WAYS)[number]["id"]>("manual");

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className={className}>
          <Plus />
          New course
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New course</DialogTitle>
          <DialogDescription>How do you want to create it?</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-[13rem_1fr]">
          <div className="flex flex-col gap-2">
            {WAYS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === selected}
                onClick={() => setSelected(id)}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg border p-3 text-left text-sm font-medium text-foreground transition-colors",
                  id === selected ? "border-primary bg-primary/10" : "border-border hover:border-primary/40",
                )}
              >
                <Icon className="size-4 text-primary" aria-hidden />
                {label}
              </button>
            ))}
          </div>
          {/* Both descriptions share one grid cell, so the dialog is as tall as the taller one and never resizes. */}
          <div aria-live="polite" className="grid rounded-lg bg-muted/50 p-4">
            {WAYS.map((way) => (
              <div
                key={way.id}
                // inert takes the hidden one out of clicks and focus at once, while it is still fading.
                inert={way.id !== selected}
                className={cn(
                  "col-start-1 row-start-1 flex flex-col gap-3 transition-[opacity,visibility] motion-reduce:transition-none",
                  // The old text leaves before the new one arrives, so the two never overlap.
                  way.id === selected ? "delay-100 duration-200" : "invisible opacity-0 duration-100",
                )}
              >
                <p className="text-sm text-foreground">{way.text}</p>
                <ul className="list-disc space-y-1 pl-4 text-sm text-muted-foreground">
                  {way.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
                <Button asChild className="mt-auto self-end">
                  <Link href={way.href}>{way.action}</Link>
                </Button>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
