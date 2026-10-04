"use client";

import { useCallback, useState } from "react";
import { Download } from "lucide-react";
import type { BillingResponse, Invoice, SeatRequest } from "@/types/proposed";
import { useAuth } from "@/lib/auth-context";
import { downloadBlob } from "@/lib/download";
import { useFeedbackAction } from "@/lib/use-feedback-action";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StateButton } from "@/components/ui/state-button";
import { cn } from "@/lib/utils";
import { dayLabel } from "./parts";
import { Chip } from "./parts";
import { Field, SettingsBody, SettingsCard, fieldCls, useSettingsDoc, useSettingsRole } from "./settings-parts";

// Figma "Admin · Plan and billing" (86:2286). Billing v1 is invoice and bank transfer: no card form, and seats
// or plan changes are requests that we confirm by email. "38 of 50 seats" in the frame is "48 of 50" here, because
// the seat count is derived from the people data (PLAN.md §11.6).

const money = (cents: number, digits = 2) => `€ ${(cents / 100).toLocaleString("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
const short = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(iso));

function SeatDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { authFetch } = useAuth();
  const [seats, setSeats] = useState(10);
  const [note, setNote] = useState("");
  const send = useFeedbackAction(
    useCallback(async () => {
      const body: SeatRequest = { seats, ...(note.trim() && { note: note.trim() }) };
      await authFetch("/billing/seat-request", { method: "POST", body });
    }, [authFetch, seats, note]),
  );
  return (
    <Dialog open={open} onOpenChange={(o) => (onOpenChange(o), !o && send.reset())}>
      <DialogContent className="max-w-110 gap-5 p-6 sm:max-w-110">
        <DialogHeader className="text-left">
          <DialogTitle className="text-lg font-semibold">Add seats</DialogTitle>
          <DialogDescription>Send us a request. We confirm by email within one working day, and nothing is charged until you agree.</DialogDescription>
        </DialogHeader>
        <Field label="Seats to add">
          <input type="number" min={1} max={1000} className={fieldCls} value={seats} onChange={(e) => setSeats(Math.max(1, Number(e.target.value) || 1))} />
        </Field>
        <Field label="Note for us (optional)">
          <input className={fieldCls} value={note} maxLength={500} placeholder="e.g. hiring in Q1" onChange={(e) => setNote(e.target.value)} />
        </Field>
        {send.state === "error" && (
          <p role="alert" className="text-sm text-destructive">
            Couldn’t send the request. Try again.
          </p>
        )}
        <div className="flex justify-end gap-2.5">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <StateButton className="w-42" state={send.state} labels={{ idle: "Send request", loading: "Sending…", success: "Request sent" }} onClick={async () => ((await send.run()) && setTimeout(() => onOpenChange(false), 1200), undefined)} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function InvoiceRow({ inv }: { inv: Invoice }) {
  const { authFetchBlob } = useAuth();
  const [error, setError] = useState(false);
  const status =
    inv.status === "paid" ? <span>Paid</span> : inv.status === "open" ? <span className="text-muted-foreground">Open</span> : <span className="font-medium text-destructive">Overdue{inv.daysOverdue ? ` ${inv.daysOverdue} days` : ""}</span>;
  async function pdf() {
    setError(false);
    try {
      downloadBlob(await authFetchBlob(`/invoices/${inv.id}/pdf`), `${inv.id}.pdf`);
    } catch {
      setError(true);
    }
  }
  return (
    <div className="grid grid-cols-[minmax(130px,220px)_minmax(90px,160px)_minmax(90px,160px)_minmax(80px,140px)_1fr] items-center py-2.5 text-[13px] text-foreground">
      <span>{inv.id}</span>
      <span>{dayLabel(inv.issuedOn)}</span>
      <span>{money(inv.amountCents)}</span>
      {status}
      <span className="flex items-center gap-2">
        <button type="button" onClick={pdf} className="flex items-center gap-1.5 rounded text-xs font-semibold text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50">
          <Download className="size-3.5" aria-hidden /> PDF
        </button>
        {error && (
          <span role="alert" className="text-[11px] font-normal text-destructive">
            Not available yet
          </span>
        )}
      </span>
    </div>
  );
}

function Billing({ data }: { data: BillingResponse }) {
  const { plan, addons, invoices } = data;
  const [seatOpen, setSeatOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const pct = Math.min(100, Math.round((plan.seatsUsed / plan.seats) * 100));
  const nearlyFull = pct >= 90;
  const overdue = invoices.find((i) => i.status === "overdue");
  return (
    <>
      {overdue && (
        <p role="alert" className="rounded-lg bg-destructive-tint px-4 py-3 text-[13px] text-destructive">
          Invoice {overdue.id} is {overdue.daysOverdue ?? ""} days overdue. Your learners are not affected. Please pay by bank transfer.
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <SettingsCard title={`${plan.name} plan`} subtitle={`${plan.seats} seats · billed ${plan.billing} · renews ${dayLabel(plan.renewsOn)}`}>
          <p className="text-2xl font-bold text-foreground">
            {money(plan.priceCents, 0)} / {plan.billing === "yearly" ? "year" : "month"}
          </p>
          <div className="flex flex-col gap-1.5">
            <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              {plan.seatsUsed} of {plan.seats} seats used {nearlyFull && <Chip tone="warning">Seats nearly full</Chip>}
            </p>
            <div className="h-2 w-full max-w-75 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Seats used">
              <div className={cn("h-full rounded-full", nearlyFull ? "bg-warning" : "bg-primary")} style={{ width: `${pct}%` }} />
            </div>
          </div>
          <div className="flex gap-2.5">
            <Button variant="outline" className="w-30" onClick={() => setPlanOpen(true)}>
              Change plan
            </Button>
            <Button className="w-25" onClick={() => setSeatOpen(true)}>
              Add seats
            </Button>
          </div>
        </SettingsCard>
        <SettingsCard title="Add-ons" subtitle="Premium courses you have requested.">
          {addons.length === 0 && <p className="text-[13px] text-muted-foreground">No add-ons yet. Premium courses show up here after you request them in the catalog.</p>}
          {addons.map((a) => (
            <div key={a.id} className="flex items-center justify-between gap-3 py-1.5">
              <p className="text-[13px] font-semibold text-foreground">{a.courseTitle}</p>
              {a.status === "active" ? <Chip tone="success">Active</Chip> : <Chip tone="warning">Requested {short(a.requestedAt)} · waiting</Chip>}
            </div>
          ))}
        </SettingsCard>
      </div>
      <SettingsCard title="Invoices" subtitle="We send invoices by email. Pay by bank transfer within 14 days.">
        <div className="overflow-x-auto">
          <div className="min-w-160">
            <div className="grid grid-cols-[minmax(130px,220px)_minmax(90px,160px)_minmax(90px,160px)_minmax(80px,140px)_1fr] rounded bg-muted px-0 py-2.5 text-[11px] font-semibold text-muted-foreground">
              <span className="pl-3">Invoice</span>
              <span>Date</span>
              <span>Amount</span>
              <span>Status</span>
              <span className="sr-only">Download</span>
            </div>
            {invoices.map((i) => (
              <InvoiceRow key={i.id} inv={i} />
            ))}
            {invoices.length === 0 && <p className="py-4 text-[13px] text-muted-foreground">No invoices yet.</p>}
          </div>
        </div>
      </SettingsCard>
      <SeatDialog open={seatOpen} onOpenChange={setSeatOpen} />
      <Dialog open={planOpen} onOpenChange={setPlanOpen}>
        <DialogContent className="max-w-110 gap-4 p-6 sm:max-w-110">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-semibold">Change plan</DialogTitle>
            <DialogDescription>Plan changes are made by us, so nothing switches by accident. Write to support@schultask.de with the plan you want and we reply within one working day.</DialogDescription>
          </DialogHeader>
          <Button variant="outline" onClick={() => setPlanOpen(false)}>
            Close
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function AdminBilling() {
  const { isAdmin } = useSettingsRole();
  const { data, failed, retry } = useSettingsDoc<BillingResponse>(isAdmin ? "/billing" : "/company");
  if (!isAdmin) return <p className="text-sm text-muted-foreground">Plan and billing is only available to admins.</p>;
  return (
    <SettingsBody data={data} failed={failed} retry={retry} what="Plan and billing">
      {data && <Billing data={data as BillingResponse} />}
    </SettingsBody>
  );
}
