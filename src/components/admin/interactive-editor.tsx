"use client";

import { Plus, Trash2 } from "lucide-react";
import { INTERACTIVE_KINDS, type InteractiveContent } from "@/lib/interactive";
import type { Hotspot } from "@/lib/image-block";
import { ProtectedMedia } from "@/components/protected-media";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// Builder editors for the interactive block and for image hotspots. Both are controlled. The caller
// keeps the draft in state and saves it when focus leaves the editor.

function Row({ label, onRemove, busy, children }: { label: string; onRemove: () => void; busy: boolean; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/30 p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-muted-foreground">{label}</span>
        <Button type="button" variant="ghost" size="icon-sm" disabled={busy} aria-label={`Remove ${label}`} onClick={onRemove}>
          <Trash2 />
        </Button>
      </div>
      {children}
    </div>
  );
}

function Field({ label, value, onChange, busy, multiline, className }: { label: string; value: string; onChange: (v: string) => void; busy: boolean; multiline?: boolean; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <Label className="text-xs">{label}</Label>
      {multiline ? (
        <Textarea value={value} rows={2} disabled={busy} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input value={value} disabled={busy} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}

function replaceAt<T>(list: T[], index: number, patch: Partial<T>): T[] {
  return list.map((item, i) => (i === index ? { ...item, ...patch } : item));
}
const removeAt = <T,>(list: T[], index: number) => list.filter((_, i) => i !== index);

export function InteractiveEditor({ content, onChange, busy }: { content: InteractiveContent; onChange: (next: InteractiveContent) => void; busy: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Kind of interactive block">
        {INTERACTIVE_KINDS.map((k) => (
          <Button
            key={k.kind}
            type="button"
            size="sm"
            variant={content.kind === k.kind ? "default" : "outline"}
            aria-pressed={content.kind === k.kind}
            disabled={busy}
            title={k.description}
            onClick={() => content.kind !== k.kind && onChange(k.empty())}
          >
            {k.label}
          </Button>
        ))}
      </div>

      {content.kind === "accordion" && (
        <>
          {content.items.map((item, i) => (
            <Row key={i} label={`Section ${i + 1}`} busy={busy} onRemove={() => onChange({ ...content, items: removeAt(content.items, i) })}>
              <Field label="Title" value={item.title} busy={busy} onChange={(title) => onChange({ ...content, items: replaceAt(content.items, i, { title }) })} />
              <Field label="Text" value={item.body} busy={busy} multiline onChange={(body) => onChange({ ...content, items: replaceAt(content.items, i, { body }) })} />
            </Row>
          ))}
          <AddButton busy={busy} label="Add section" onClick={() => onChange({ ...content, items: [...content.items, { title: "", body: "" }] })} />
        </>
      )}

      {content.kind === "flashcards" && (
        <>
          {content.cards.map((card, i) => (
            <Row key={i} label={`Card ${i + 1}`} busy={busy} onRemove={() => onChange({ ...content, cards: removeAt(content.cards, i) })}>
              <Field label="Front (question)" value={card.front} busy={busy} onChange={(front) => onChange({ ...content, cards: replaceAt(content.cards, i, { front }) })} />
              <Field label="Back (answer)" value={card.back} busy={busy} multiline onChange={(back) => onChange({ ...content, cards: replaceAt(content.cards, i, { back }) })} />
            </Row>
          ))}
          <AddButton busy={busy} label="Add card" onClick={() => onChange({ ...content, cards: [...content.cards, { front: "", back: "" }] })} />
        </>
      )}

      {content.kind === "timeline" && (
        <>
          {content.events.map((event, i) => (
            <Row key={i} label={`Event ${i + 1}`} busy={busy} onRemove={() => onChange({ ...content, events: removeAt(content.events, i) })}>
              <div className="grid gap-2 sm:grid-cols-[160px_1fr]">
                <Field label="Date" value={event.date} busy={busy} onChange={(date) => onChange({ ...content, events: replaceAt(content.events, i, { date }) })} />
                <Field label="Title" value={event.title} busy={busy} onChange={(title) => onChange({ ...content, events: replaceAt(content.events, i, { title }) })} />
              </div>
              <Field label="Text" value={event.body} busy={busy} multiline onChange={(body) => onChange({ ...content, events: replaceAt(content.events, i, { body }) })} />
            </Row>
          ))}
          <AddButton busy={busy} label="Add event" onClick={() => onChange({ ...content, events: [...content.events, { date: "", title: "", body: "" }] })} />
        </>
      )}
    </div>
  );
}

function AddButton({ busy, label, onClick }: { busy: boolean; label: string; onClick: () => void }) {
  return (
    <Button type="button" variant="secondary" size="sm" className="w-fit" disabled={busy} onClick={onClick}>
      <Plus />
      {label}
    </Button>
  );
}

// Click the image to drop a pin. Each pin has a title and text that the learner sees when pressing it.
export function HotspotEditor({ src, hotspots, onChange, busy }: { src: string; hotspots: Hotspot[]; onChange: (next: Hotspot[]) => void; busy: boolean }) {
  function place(e: React.MouseEvent<HTMLDivElement>) {
    if (busy || hotspots.length >= 20) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - box.left) / box.width) * 1000) / 10;
    const y = Math.round(((e.clientY - box.top) / box.height) * 1000) / 10;
    onChange([...hotspots, { id: crypto.randomUUID(), x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)), title: "", body: "" }]);
  }
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/30 p-3">
      <div>
        <p className="text-sm font-medium text-foreground">Hotspots (tips on the image)</p>
        <p className="text-xs text-muted-foreground">Click the image to add a pin. The learner presses a pin to read its tip. Up to 20 pins.</p>
      </div>
      <div className="relative w-fit max-w-full cursor-crosshair" onClick={place}>
        <ProtectedMedia type="image" src={src} alt="" className="max-h-80 w-auto max-w-full object-contain" />
        {hotspots.map((h, i) => (
          <span
            key={h.id}
            style={{ left: `${h.x}%`, top: `${h.y}%` }}
            className="pointer-events-none absolute flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-primary text-xs font-bold text-primary-foreground shadow"
          >
            {i + 1}
          </span>
        ))}
      </div>
      {hotspots.map((h, i) => (
        <Row key={h.id} label={`Pin ${i + 1}`} busy={busy} onRemove={() => onChange(removeAt(hotspots, i))}>
          <Field label="Title" value={h.title} busy={busy} onChange={(title) => onChange(replaceAt(hotspots, i, { title }))} />
          <Field label="Tip text" value={h.body} busy={busy} multiline onChange={(body) => onChange(replaceAt(hotspots, i, { body }))} />
        </Row>
      ))}
    </div>
  );
}
