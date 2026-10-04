"use client";

import { useState } from "react";
import { Check, Download } from "lucide-react";
import type { ExportReportRequest, ExportReportResponse, ReportType } from "@/types/proposed";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// Figma "Export report" dialog (86:2865): pick a report, a period and a format. Names are replaced with IDs by
// default; the server decides who may switch that off, so the choice is only offered, never assumed.

const REPORTS: { id: ReportType; title: string; text: string }[] = [
  { id: "completion_by_person", title: "Completion by person", text: "One row per person and course" },
  { id: "completion_by_course", title: "Completion by course", text: "Totals per course and team" },
  { id: "certificate_register", title: "Certificate register", text: "All certificates with verify links" },
];
const PERIODS: { id: ExportReportRequest["period"]; label: string }[] = [
  { id: "last_30_days", label: "Last 30 days" },
  { id: "last_90_days", label: "Last 90 days" },
  { id: "last_12_months", label: "Last 12 months" },
  { id: "all_time", label: "All time" },
];

const field = "h-10 w-full rounded-lg border border-input bg-background px-3 text-[13px] text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

export function ExportDialog({ open, onOpenChange, teamId, courseId }: { open: boolean; onOpenChange: (open: boolean) => void; teamId?: string; courseId?: string }) {
  const { authFetch } = useAuth();
  const [type, setType] = useState<ReportType>("completion_by_person");
  const [period, setPeriod] = useState<ExportReportRequest["period"]>("last_12_months");
  const [format, setFormat] = useState<ExportReportRequest["format"]>("csv");
  const [pseudonymise, setPseudonymise] = useState(true);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [result, setResult] = useState<ExportReportResponse | null>(null);

  async function run() {
    setState("loading");
    try {
      const body: ExportReportRequest = { type, period, format, pseudonymise, teamId, courseId };
      setResult(await authFetch<ExportReportResponse>("/reports/export", { method: "POST", body }));
      setState("idle");
    } catch {
      setState("error");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) {
          setResult(null);
          setState("idle");
        }
      }}
    >
      <DialogContent className="max-w-92.5 gap-5 p-6 sm:max-w-92.5">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold">Export report</DialogTitle>
          <DialogDescription>Proof of training for auditors and works councils.</DialogDescription>
        </DialogHeader>

        {result ? (
          <div className="flex flex-col gap-4" role="status">
            {result.status === "ready" && (
              <>
                <p className="flex items-center gap-2 text-sm font-semibold text-success">
                  <Check className="size-4" aria-hidden /> Your report is ready
                </p>
                <p className="text-[13px] text-muted-foreground">
                  {result.fileName} · {Math.max(1, Math.round(result.sizeBytes / 1024))} KB. The link works for a few days.
                </p>
                <Button asChild>
                  <a href={result.downloadUrl} download={result.fileName}>
                    <Download aria-hidden /> Download
                  </a>
                </Button>
              </>
            )}
            {result.status === "emailed" && <p className="text-sm text-foreground">This report is large, so we build it in the background. The link arrives by email when it is ready.</p>}
            {result.status === "empty" && <p className="text-sm text-foreground">Nothing to export for this period. Try a longer one.</p>}
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        ) : (
          <>
            <div role="radiogroup" aria-label="Report" className="flex flex-col gap-2">
              {REPORTS.map((r) => (
                <label
                  key={r.id}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-[10px] border px-3.5 py-3 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50",
                    type === r.id ? "border-2 border-primary bg-primary-tint" : "border-border bg-card hover:bg-accent",
                  )}
                >
                  <input type="radio" name="report" className="sr-only" checked={type === r.id} onChange={() => setType(r.id)} />
                  <span aria-hidden className={cn("flex size-4.5 shrink-0 items-center justify-center rounded-full border-2", type === r.id ? "border-primary" : "border-input")}>
                    {type === r.id && <span className="size-2 rounded-full bg-primary" />}
                  </span>
                  <span className="flex flex-col">
                    <span className="text-[13px] font-bold text-foreground">{r.title}</span>
                    <span className="text-[11px] text-muted-foreground">{r.text}</span>
                  </span>
                </label>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5 text-xs font-medium text-foreground">
                Period
                <select className={field} value={period} onChange={(e) => setPeriod(e.target.value as typeof period)}>
                  {PERIODS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium text-foreground">
                Format
                <select className={field} value={format} onChange={(e) => setFormat(e.target.value as typeof format)}>
                  <option value="csv">CSV</option>
                  <option value="xlsx">Excel (XLSX)</option>
                </select>
              </label>
            </div>
            <label className="flex items-center gap-2.5 rounded-lg bg-secondary px-3 py-2.5 text-xs text-foreground">
              <input type="checkbox" checked={pseudonymise} onChange={(e) => setPseudonymise(e.target.checked)} className="size-4 accent-primary" />
              Replace names with IDs (recommended for sharing outside HR)
            </label>
            {state === "error" && (
              <p className="text-sm text-destructive" role="alert">
                Couldn&rsquo;t create the report. Try again.
              </p>
            )}
            <div className="flex justify-end gap-3">
              <Button variant="outline" className="h-10" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button className="h-10 px-6" onClick={run} disabled={state === "loading"}>
                {state === "loading" ? "Exporting…" : "Export"}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
