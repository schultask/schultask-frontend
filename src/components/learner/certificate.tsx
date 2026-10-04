"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import qrcode from "qrcode-generator";
import { ShieldCheck } from "lucide-react";
import type { Certificate } from "@/types/proposed";
import { formatLongDay } from "@/lib/learner-data";

// Figma "Certificate · A4 landscape" (68:1622): 1123 × 794 px, i.e. A4 at 96 dpi. It is paper, so it keeps
// its own colours in dark mode. `CertificatePreview` scales the same sheet down to the width it is given.

export const CERT_W = 1123;
export const CERT_H = 794;

function QrCode({ value, size }: { value: string; size: number }) {
  const path = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(value);
    qr.make();
    const n = qr.getModuleCount();
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + 1} ${r + 1}h1v1h-1z`;
    return { d, n };
  }, [value]);
  const quiet = 1;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${path.n + 2 * quiet} ${path.n + 2 * quiet}`} shapeRendering="crispEdges" role="img" aria-label="QR code to verify this certificate">
      <rect width="100%" height="100%" fill="#fff" />
      <path d={path.d} fill="#16161f" />
    </svg>
  );
}

const muted = "text-[#6b6f7a]";

export function CertificateSheet({ cert }: { cert: Certificate }) {
  const facts = [`${cert.moduleCount} modules`, `${cert.durationMinutes} minutes`, ...(cert.quizScorePct != null ? [`Final quiz ${cert.quizScorePct}%`] : [])].join(" · ");
  return (
    <div className="relative flex flex-col items-center justify-between overflow-hidden bg-white p-18 text-[#16161f]" style={{ width: CERT_W, height: CERT_H }}>
      <div className="absolute top-0 left-0 h-3 w-full" style={{ backgroundImage: "linear-gradient(179deg, rgb(104, 96, 238) 0%, rgb(48, 42, 160) 71.4%)" }} />
      <div className="absolute top-6 left-6 h-[746px] w-[1075px] rounded-[14px] border-2 border-[#e6e5fb]" />

      <div className="relative flex w-full items-center">
        <p className="text-[26px] font-semibold tracking-[-0.01em]">Schultask</p>
        <span className="flex-1" />
        <div className="flex flex-col items-end gap-0.5">
          <p className={`text-[10px] font-medium tracking-[0.08em] ${muted}`}>CERTIFICATE ID</p>
          <p className="text-[13px] font-semibold">{cert.id}</p>
        </div>
      </div>

      <div className="relative flex flex-col items-center gap-3">
        <div className="flex items-center gap-2 rounded-full bg-[#e6e5fb] px-3.5 py-1.5 text-[#4f47e5]">
          <ShieldCheck className="size-3.5" aria-hidden />
          <p className="text-[11px] font-semibold tracking-[0.1em]">CERTIFICATE OF COMPLETION</p>
        </div>
        <p className={`text-[15px] ${muted}`}>This certifies that</p>
        <p className="text-[58px] leading-tight font-semibold tracking-[-0.03em]">{cert.holderName}</p>
        <div className="h-0.5 w-105 rounded-sm bg-[#4f47e5]" />
        <p className={`text-[15px] ${muted}`}>has successfully completed the course</p>
        <p className="text-[34px] font-semibold tracking-[-0.015em] text-[#4f47e5]">{cert.courseTitle}</p>
        <p className={`text-sm ${muted}`}>{facts}</p>
      </div>

      <div className="relative flex w-full items-end gap-10">
        <div className="flex flex-col gap-1">
          <p className={`text-[11px] font-medium tracking-[0.06em] ${muted}`}>COMPLETED ON</p>
          <p className="text-[15px] font-semibold">{formatLongDay(cert.completedAt)}</p>
          {cert.validUntil && <p className={`text-xs ${muted}`}>Valid until {formatLongDay(cert.validUntil)}</p>}
        </div>
        <span className="flex-1" />
        <div className="flex flex-col gap-1.5">
          <p className="text-xl font-medium">{cert.issuedBy.signerName}</p>
          <div className="h-px w-60 bg-[#16161f]" />
          <p className={`text-xs ${muted}`}>
            {cert.issuedBy.signerTitle} · {cert.issuedBy.companyName}
          </p>
        </div>
        <span className="flex-1" />
        <div className="flex items-center gap-3">
          <QrCode value={cert.verifyUrl} size={88} />
          <div className="flex flex-col gap-0.5">
            <p className="text-xs font-semibold">Verify this certificate</p>
            <p className={`text-[11px] ${muted}`}>{cert.verifyUrl.replace(/^https?:\/\//, "")}</p>
            <p className={`text-[11px] ${muted}`}>Hosted in Germany</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The sheet scaled to the width of its container, with the page's drop shadow. */
export function CertificatePreview({ cert }: { cert: Certificate }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const scale = width / CERT_W;
  return (
    <div ref={box} className="w-full overflow-hidden rounded-xl border border-border shadow-[0_8px_10px_rgba(26,26,102,0.12)]" style={{ height: width ? CERT_H * scale : undefined, aspectRatio: width ? undefined : `${CERT_W} / ${CERT_H}` }}>
      {width > 0 && (
        <div style={{ width: CERT_W, height: CERT_H, transform: `scale(${scale})`, transformOrigin: "top left" }}>
          <CertificateSheet cert={cert} />
        </div>
      )}
    </div>
  );
}
