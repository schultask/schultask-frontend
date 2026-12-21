"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

// Grainy coloured waves that hang off the side of a section like a flag, as in the pitch deck. A wave fades out at
// both ends, so it never touches a section edge and never ends in a straight cut. Sections pick where theirs sit,
// and sides alternate down the page. Each wave ripples slowly, and only while it is on screen.
// Put it as the first child of a section with `relative isolate overflow-hidden`.
export type WaveSpec = { side: "left" | "right"; at: number; palette: "warm" | "cool" };

// Colours run from one end of the wave to the other.
const STOPS = {
  warm: ["#ffe27a", "#ffa8dc", "#c9a8ff", "#98f0ff"],
  cool: ["#d25cff", "#8df0ff", "#ffe27a", "#ffa8dc"],
};

// Two ribbons per wave: a wide pale one behind and a narrower, stronger one in front, with their ripples out of step.
const RIBBONS = [
  { depth: 0.7, amp: 0.08, alpha: 0.62, phase: 0, shift: 0 },
  { depth: 0.46, amp: 0.1, alpha: 0.88, phase: 1.7, shift: 2 },
];
const FEATHER = 18; // soft edge, in pixels of the small drawing
const PASSES = 7;
const SAMPLES = 32;
const SCALE = 0.35; // the wave is drawn small and scaled up, which also softens it

// Fixed grain: the specks stay where they are while the wave moves under them.
function makeGrain(size: number) {
  const grain = new Uint8Array(size);
  for (let i = 0; i < size; i++) grain[i] = Math.random() * 255;
  return grain;
}

// Drawn for the right side. The left side is the same drawing flipped with CSS.
function draw(canvas: HTMLCanvasElement, small: HTMLCanvasElement, grain: Uint8Array, palette: keyof typeof STOPS, t: number) {
  const W = canvas.width;
  const H = canvas.height;
  const w = small.width;
  const h = small.height;
  const sctx = small.getContext("2d")!;
  sctx.clearRect(0, 0, w, h);
  const colours = STOPS[palette];
  for (const r of RIBBONS) {
    const g = sctx.createLinearGradient(w, 0, w - w * r.depth, h);
    for (let i = 0; i < colours.length; i++) g.addColorStop(i / (colours.length - 1), colours[(i + r.shift) % colours.length]);
    sctx.fillStyle = g;
    sctx.globalAlpha = 1 - Math.pow(1 - r.alpha, 1 / PASSES);
    for (let p = 0; p < PASSES; p++) {
      const offset = (p / (PASSES - 1) - 0.5) * FEATHER;
      sctx.beginPath();
      sctx.moveTo(w + 10, -10);
      for (let s = 0; s <= SAMPLES; s++) {
        const u = s / SAMPLES;
        const bump = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 1.1); // 0 at both ends
        const ripple = Math.sin(u * 7 - t * 1.1 + r.phase) * 0.6 + Math.sin(u * 15 + t * 0.8 + r.phase * 2) * 0.4;
        const depth = r.depth * w * bump + r.amp * w * ripple * Math.sqrt(bump) + offset * Math.min(1, bump * 4);
        sctx.lineTo(w - Math.max(0, depth), u * h);
      }
      sctx.lineTo(w + 10, h + 10);
      sctx.closePath();
      sctx.fill();
    }
  }
  sctx.globalAlpha = 1;

  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(small, 0, 0, W, H);

  // The grain: each pixel is kept or dropped against a fixed random value, so the soft edge dissolves into dots.
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  for (let p = 0, i = 3; p < grain.length; p++, i += 4) {
    const a = d[i] / 255;
    if (a === 0) continue;
    const kept = Math.min(1, Math.max(0, (a - (grain[p] / 255) * 0.75) / 0.3));
    d[i] = 255 * (0.4 * a + 0.6 * kept);
  }
  ctx.putImageData(img, 0, 0);
}

function Wave({ side, at, palette, seed }: WaveSpec & { seed: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const small = document.createElement("canvas");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let grain = new Uint8Array(0);
    let t = seed;
    let frame = 0;
    let last = 0;
    let visible = false;

    const size = () => {
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(width));
      canvas.height = Math.max(1, Math.round(height));
      small.width = Math.max(1, Math.round(width * SCALE));
      small.height = Math.max(1, Math.round(height * SCALE));
      grain = makeGrain(canvas.width * canvas.height);
      draw(canvas, small, grain, palette, t);
    };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 40) return; // about 25 frames a second is plenty for a slow wave
      t += (now - last) / 1000 || 0;
      last = now;
      draw(canvas, small, grain, palette, t);
    };
    const play = () => {
      if (still || frame || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    size();
    const resize = new ResizeObserver(size);
    resize.observe(canvas);
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) play();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    watch.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
    };
  }, [palette, seed]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      style={{ top: `${at}%` }}
      // On a phone the wave is a thin strip, so it never sits behind the text.
      className={cn("absolute h-[min(75%,560px)] w-[clamp(72px,21vw,320px)] -translate-y-1/2 dark:opacity-40", side === "right" ? "right-0" : "left-0 -scale-x-100")}
    />
  );
}

export function Glow({ waves, className }: { waves: WaveSpec[]; className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10", className)}>
      {waves.map((wave, i) => (
        <Wave key={i} {...wave} seed={i * 3} />
      ))}
    </div>
  );
}
