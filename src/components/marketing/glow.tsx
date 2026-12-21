"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

// Grainy coloured waves that hang off the side of a section like a flag, in two opposite corners, as in the pitch
// deck. Each section picks which pair, so the page changes direction as you scroll. The edge ripples slowly, and
// only while the section is on screen. Put it as the first child of a section with `relative isolate overflow-hidden`.
export type Corners = "tr-bl" | "tl-br";

type Palette = "warm" | "cool";

// Colours run from the corner outward along the wave.
const STOPS: Record<Palette, string[]> = {
  warm: ["#ffe27a", "#ffa8dc", "#c9a8ff", "#98f0ff"],
  cool: ["#d25cff", "#8df0ff", "#ffe27a", "#ffa8dc"],
};

// Two ribbons per corner: a wide pale one behind and a narrower, stronger one in front, with their waves out of step.
const RIBBONS = [
  { depth: 0.95, amp: 0.1, alpha: 0.5, phase: 0, shift: 0 },
  { depth: 0.62, amp: 0.12, alpha: 0.78, phase: 1.7, shift: 2 },
];
const FEATHER = 16; // soft edge, in pixels of the small drawing
const PASSES = 7;
const SAMPLES = 28;
const SCALE = 0.35; // the wave is drawn small and scaled up, which also softens it

let noise: HTMLCanvasElement | null = null;
// Fine specks, white and black at random strength. Drawn only over the colour, so the page stays clean.
function noiseTile() {
  if (noise) return noise;
  noise = document.createElement("canvas");
  noise.width = noise.height = 160;
  const ctx = noise.getContext("2d")!;
  const img = ctx.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() < 0.5 ? 255 : 0;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = Math.random() < 0.6 ? 0 : Math.random() * 48;
  }
  ctx.putImageData(img, 0, 0);
  return noise;
}

// Everything is drawn for the top-right corner. The other corners are the same drawing flipped with CSS.
function draw(canvas: HTMLCanvasElement, small: HTMLCanvasElement, palette: Palette, t: number) {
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
        const taper = Math.pow(1 - u, 0.85);
        const ripple = Math.sin(u * 7 - t * 1.1 + r.phase) * 0.6 + Math.sin(u * 15 + t * 0.8 + r.phase * 2) * 0.4;
        const depth = r.depth * w * taper + r.amp * w * ripple * (0.35 + 0.65 * Math.min(1, u / 0.35)) * Math.sqrt(taper) + offset;
        sctx.lineTo(w - Math.max(0, depth), u * h);
      }
      sctx.lineTo(w + 10, h + 10);
      sctx.closePath();
      sctx.fill();
    }
  }
  sctx.globalAlpha = 1;

  const ctx = canvas.getContext("2d")!;
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(small, 0, 0, W, H);
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = ctx.createPattern(noiseTile(), "repeat")!;
  ctx.fillRect(0, 0, W, H);
  // The far end fades out, so the wave never finishes in a straight cut.
  ctx.globalCompositeOperation = "destination-out";
  const fade = ctx.createLinearGradient(0, H * 0.55, 0, H);
  fade.addColorStop(0, "rgba(0,0,0,0)");
  fade.addColorStop(1, "rgba(0,0,0,1)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "source-over";
}

function Wave({ palette, className, seed }: { palette: Palette; className: string; seed: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const small = document.createElement("canvas");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
      draw(canvas, small, palette, t);
    };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 33) return; // about 30 frames a second is plenty for a slow wave
      t += (now - last) / 1000 || 0;
      last = now;
      draw(canvas, small, palette, t);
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

  return <canvas ref={ref} aria-hidden className={cn("absolute h-[min(100%,560px)] w-[clamp(160px,21vw,320px)] dark:opacity-40", className)} />;
}

export function Glow({ corners, className }: { corners: Corners; className?: string }) {
  const right = corners === "tr-bl";
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10", className)}>
      <Wave palette="warm" seed={0} className={cn("top-0", right ? "right-0" : "left-0 -scale-x-100")} />
      <Wave palette="cool" seed={3} className={cn("bottom-0 -scale-y-100", right ? "left-0 -scale-x-100" : "right-0")} />
    </div>
  );
}
