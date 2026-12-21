"use client";

import { useRef, useState } from "react";
import { FileText, Loader2, Paperclip, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

type Source = { id: string; filename: string; characters: number; addedAt: string };

const MAX_BYTES = 20 * 1024 * 1024;

// The documents a course was written from. When the AI writes a lesson or the course again, it reads these and cites them.
export function CourseSources({ courseId }: { courseId: string }) {
  const { authFetch, authUpload } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Source[] | null>(null);
  const [working, setWorking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const base = `/ai/courses/${courseId}/sources`;

  async function load() {
    try {
      setItems(await authFetch<Source[]>(base));
    } catch {
      setError("Could not load the sources.");
    }
  }

  async function show(next: boolean) {
    setOpen(next);
    if (!next) return;
    setError(null);
    setItems(null);
    await load();
  }

  async function add(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (file.size > MAX_BYTES) return setError("Too large. Maximum is 20 MB.");
    setWorking("add");
    try {
      await authUpload(base, file);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not add this file.");
    }
    setWorking(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function remove(id: string) {
    setWorking(id);
    setError(null);
    try {
      await authFetch(`${base}/${id}`, { method: "DELETE" });
      await load();
    } catch {
      setError("Could not remove this source.");
    }
    setWorking(null);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => void show(v)}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <FileText aria-hidden /> Sources
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Sources</DialogTitle>
          <DialogDescription>The documents this course is written from. When the AI writes a lesson or the course again, it reads these and quotes them. They are deleted with the course.</DialogDescription>
        </DialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {!items && !error && <div className="h-20 skeleton rounded-lg" aria-busy aria-label="Loading sources" />}
        {items?.length === 0 && <p className="text-sm text-muted-foreground">No documents. The AI writes from the course brief alone, so its text has no quotes to check.</p>}
        <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
          {items?.map((s) => (
            <li key={s.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
              <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-foreground">{s.filename}</p>
                <p className="text-xs text-muted-foreground">
                  {s.characters.toLocaleString()} characters · added {new Date(s.addedAt).toLocaleDateString()}
                </p>
              </div>
              <Button size="icon-sm" variant="ghost" aria-label={`Remove ${s.filename}`} disabled={working !== null} onClick={() => void remove(s.id)}>
                {working === s.id ? <Loader2 className="animate-spin" aria-hidden /> : <Trash2 aria-hidden />}
              </Button>
            </li>
          ))}
        </ul>
        {items && items.reduce((n, s) => n + s.characters, 0) > 15000 && (
          <p className="text-xs text-muted-foreground">The AI reads the first 15,000 characters of all documents together. Anything after that is not used.</p>
        )}
        <input ref={fileRef} type="file" accept=".pdf,.docx,.txt,.md" className="sr-only" tabIndex={-1} onChange={(e) => void add(e.target.files?.[0])} />
        <Button variant="outline" disabled={working !== null || !items} onClick={() => fileRef.current?.click()}>
          {working === "add" ? <Loader2 className="animate-spin" aria-hidden /> : <Paperclip aria-hidden />} Add a document
        </Button>
      </DialogContent>
    </Dialog>
  );
}
