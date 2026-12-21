"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api";

// One button for "write this again with AI" at every level: a block, a lesson or a whole course.
// The author may say what should change. The dialog says what is lost, because the old text is replaced.
export function RegenerateButton({
  title,
  warning,
  onRegenerate,
  disabled,
  compact,
}: {
  title: string;
  warning: string;
  onRegenerate: (instruction: string) => Promise<unknown>;
  disabled?: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await onRegenerate(instruction.trim());
      setOpen(false);
      setInstruction("");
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
        <Textarea value={instruction} onChange={(e) => setInstruction(e.target.value)} rows={3} maxLength={500} aria-label="What should change" placeholder="What should change? For example: shorter, more examples, use a timeline. Leave empty to write it again." />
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
