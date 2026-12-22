"use client";

import { ApiError } from "@/lib/api";
import { useEffect, useState } from "react";
import { ImageIcon, Loader2, Search } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// Lets an author find a free picture for an image block. It shows only when the company switched picture search on
// and the server has a key. The chosen picture is downloaded by the server, so learners never load it from the
// picture service. The service asks to be named beside its results, so the dialog says where they come from.

type Hit = { id: string; previewUrl: string; width: number; height: number; author: string; pageUrl: string; tags: string; kind: string };
type Kind = "all" | "illustration" | "vector" | "photo";
const KINDS: { value: Kind; label: string }[] = [
  { value: "all", label: "All" },
  { value: "illustration", label: "Illustrations" },
  { value: "vector", label: "Vectors" },
  { value: "photo", label: "Photos" },
];

let status: Promise<{ enabled: boolean; source: string }> | null = null;

export function FindPictureButton({ query, wide, disabled, onPick }: { query: string; wide: boolean; disabled?: boolean; onPick: (id: string) => Promise<unknown> }) {
  const { authFetch } = useAuth();
  const [on, setOn] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    status ??= authFetch<{ enabled: boolean; source: string }>("/images/status").catch(() => {
      status = null;
      return { enabled: false, source: "" };
    });
    void status.then((s) => setOn(s.enabled));
  }, [authFetch]);
  if (!on) return null;
  return (
    <>
      <Button type="button" variant="secondary" size="sm" disabled={disabled} onClick={() => setOpen(true)}>
        <ImageIcon aria-hidden /> Find a picture
      </Button>
      {open && <PictureDialog initialQuery={query} wide={wide} onClose={() => setOpen(false)} onPick={onPick} />}
    </>
  );
}

function PictureDialog({ initialQuery, wide, onClose, onPick }: { initialQuery: string; wide: boolean; onClose: () => void; onPick: (id: string) => Promise<unknown> }) {
  const { authFetch } = useAuth();
  const [q, setQ] = useState(initialQuery.slice(0, 100));
  const [kind, setKind] = useState<Kind>("illustration");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function search() {
    if (!q.trim()) return;
    setBusy("search");
    setError(null);
    try {
      setHits(await authFetch<Hit[]>(`/images/search?q=${encodeURIComponent(q.trim())}&kind=${kind}${wide ? "&wide=1" : ""}`));
    } catch (e) {
      setError(e instanceof ApiError && e.status === 429 ? e.message : "The picture service did not answer. Try again.");
    } finally {
      setBusy(null);
    }
  }

  // Runs the first search when the dialog opens.
  useEffect(() => {
    void search();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  async function choose(hit: Hit) {
    setBusy(hit.id);
    setError(null);
    try {
      await onPick(hit.id);
      onClose();
    } catch (e) {
      setError(e instanceof ApiError && e.status === 429 ? e.message : "That picture could not be loaded. Try another.");
      setBusy(null);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Find a picture</DialogTitle>
          <DialogDescription>Free pictures from Pixabay. Check that a picture fits your lesson before you use it.</DialogDescription>
        </DialogHeader>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void search();
          }}
        >
          <Input value={q} maxLength={100} onChange={(e) => setQ(e.target.value)} aria-label="Search words" placeholder="For example: security shield" />
          <Button type="submit" disabled={busy === "search"}>
            {busy === "search" ? <Loader2 className="animate-spin" aria-hidden /> : <Search aria-hidden />} Search
          </Button>
        </form>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Kind of picture">
          {KINDS.map((k) => (
            <Button key={k.value} type="button" size="sm" variant={kind === k.value ? "default" : "outline"} aria-pressed={kind === k.value} onClick={() => setKind(k.value)}>
              {k.label}
            </Button>
          ))}
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="grid max-h-[50dvh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3">
          {hits?.map((hit) => (
            <button
              key={hit.id}
              type="button"
              disabled={busy !== null}
              onClick={() => void choose(hit)}
              className={cn("group flex flex-col gap-1 rounded-lg border border-border p-2 text-left outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60")}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={hit.previewUrl} alt={hit.tags} className="h-28 w-full rounded object-contain" loading="lazy" />
              <span className="truncate text-xs text-muted-foreground">{busy === hit.id ? "Saving…" : `by ${hit.author}`}</span>
            </button>
          ))}
          {hits && hits.length === 0 && <p className="col-span-full text-sm text-muted-foreground">No pictures found. Try other words.</p>}
        </div>
        <p className="text-xs text-muted-foreground">Pictures by Pixabay and its artists.</p>
      </DialogContent>
    </Dialog>
  );
}
