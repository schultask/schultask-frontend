"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

// Changes authors ask for most. A chip adds its sentence to what the AI is told, next to anything typed.
export type Change = { label: string; ask: string };
export const WORDING: Change[] = [
  { label: "Simpler words", ask: "Use simpler, plainer words and shorter sentences" },
  { label: "Friendlier", ask: "Use a warmer, friendlier tone" },
  { label: "More formal", ask: "Use a more formal, professional tone" },
];
export const BLOCK_CHANGES: Change[] = [{ label: "Shorter", ask: "Make it shorter" }, { label: "Longer", ask: "Add more detail" }, ...WORDING];
export const LESSON_CHANGES: Change[] = [
  { label: "Shorter", ask: "Make the lesson shorter, with fewer blocks" },
  { label: "More examples", ask: "Add more real examples from daily work" },
  { label: "More practice", ask: "Add more practice questions and interactive blocks" },
  ...WORDING,
];
export const COURSE_CHANGES: Change[] = [
  { label: "Fewer lessons", ask: "Use fewer lessons and keep each one short" },
  { label: "More practice", ask: "Add more practice and interactive blocks in every lesson" },
  ...WORDING,
];

// One button for "write this again with AI" at every level: a block, a lesson or a whole course.
// The author may say what should change. The dialog says what is lost, because the old text is replaced.
export function RegenerateButton({
  title,
  warning,
  onRegenerate,
  disabled,
  compact,
  changes = [],
}: {
  title: string;
  warning: string;
  onRegenerate: (instruction: string) => Promise<unknown>;
  disabled?: boolean;
  compact?: boolean;
  changes?: Change[];
}) {
  const [open, setOpen] = useState(false);
  const [instruction, setInstruction] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await onRegenerate([...changes.filter((c) => picked.includes(c.label)).map((c) => c.ask), instruction.trim()].filter(Boolean).join(". ").slice(0, 500));
      setOpen(false);
      setInstruction("");
      setPicked([]);
    } catch (e) {
      setError(e instanceof ApiError && e.status !== 502 ? e.message : "The AI did not answer. Try again.");
    }
    setBusy(false);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
      <DialogTrigger asChild>
        {compact ? (
          <Button variant="ghost" size="icon-sm" disabled={disabled} aria-label={title}>
            <Sparkles />
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled={disabled}>
            <Sparkles /> {title}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-120 gap-4 p-6 sm:max-w-120">
        <DialogHeader className="gap-1 text-left">
          <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
          <DialogDescription>{warning}</DialogDescription>
        </DialogHeader>
        {changes.length > 0 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Common changes">
            {changes.map((c) => {
              const on = picked.includes(c.label);
              return (
                <button
                  key={c.label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPicked((p) => (on ? p.filter((x) => x !== c.label) : [...p, c.label]))}
                  className={cn("rounded-full border px-3 py-1 text-xs font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50", on ? "border-primary bg-primary-tint text-primary" : "border-border bg-card text-foreground hover:bg-accent")}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        )}
        <Textarea value={instruction} onChange={(e) => setInstruction(e.target.value)} rows={3} maxLength={500} aria-label="What should change" placeholder={changes.length > 0 ? "Anything else? For example: use a timeline. Leave empty to write it again." : "What should change? For example: shorter, more examples, use a timeline. Leave empty to write it again."} />
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button disabled={busy} onClick={submit}>
            {busy ? <Loader2 className="animate-spin" /> : <Sparkles />} {busy ? "Writing…" : "Regenerate"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
