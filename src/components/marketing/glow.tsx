"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

// Grainy coloured waves that hang off the side of a section like a flag, as in the pitch deck. A wave fades out at
// both ends, so it never touches a section edge. Sections only say which side and roughly how far down. Everything
// else is drawn at random on each visit: size, colours, gradient direction, how many ribbons, how much of the wave
// shows (from about a third to all of it, never less than a set minimum of what is on screen) and how it ripples. While you watch, the form keeps changing slowly.
// Put it as the first child of a section with `relative isolate overflow-hidden`.
export type WaveSpec = { side: "left" | "right"; at: number };

const COLOURS = ["#ffe27a", "#ffc58a", "#ffa8dc", "#ff8fcf", "#c9a8ff", "#d25cff", "#9ab8ff", "#98f0ff", "#a6f5d4"];

type Ribbon = { depth: number; amp: number; alpha: number; phase: number; k1: number; k2: number; speed: number; shift: number };
type Look = { colours: string[]; angle: number; ribbons: Ribbon[]; width: number; height: number; visible: number; top: number };

const MIN_SHOWN = 0.6;
const between = (a: number, b: number) => a + Math.random() * (b - a);

function randomLook(at: number): Look {
  const pool = [...COLOURS].sort(() => Math.random() - 0.5);
  const count = Math.random() < 0.4 ? 3 : 2;
  const height = between(0.6, 0.9);
  const width = between(0.9, 1.4);
  // However little of the wave is on the page, the part you see is never smaller than this share of a full wave.
  const visible = Math.max(Math.random() < 0.15 ? between(0.3, 0.5) : between(0.5, 1), MIN_SHOWN / width);
  // Kept inside the section, so the wave fades out before it reaches an edge.
  const top = Math.min(98 - height * 50, Math.max(2 + height * 50, at + between(-12, 12)));
  return {
    colours: pool.slice(0, Math.random() < 0.5 ? 3 : 4),
    angle: between(0, Math.PI * 2),
    ribbons: Array.from({ length: count }, (_, i) => ({
      depth: between(0.78, 0.9) - i * between(0.2, 0.3),
      amp: between(0.06, 0.15),
      alpha: i === 0 ? between(0.45, 0.65) : between(0.65, 0.9),
      phase: between(0, 6.3),
      k1: between(4, 9),
      k2: between(10, 18),
      speed: between(0.7, 1.4),
      shift: Math.floor(between(0, 4)),
    })),
    width,
    height,
    visible,
    top,
  };
}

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
function draw(canvas: HTMLCanvasElement, small: HTMLCanvasElement, grain: Uint8Array, look: Look, t: number) {
  const W = canvas.width;
  const H = canvas.height;
  const w = small.width;
  const h = small.height;
  const sctx = small.getContext("2d")!;
  sctx.clearRect(0, 0, w, h);
  const n = look.colours.length;
  for (const r of look.ribbons) {
    // The gradient turns slowly and its colours drift along it.
    const angle = look.angle + 0.35 * Math.sin(t * 0.12 + r.phase);
    const reach = 0.4 * Math.hypot(w, h);
    const [dx, dy] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
    const g = sctx.createLinearGradient(w * 0.6 - dx, h * 0.5 - dy, w * 0.6 + dx, h * 0.5 + dy);
    let last = -0.02;
    for (let i = 0; i < n; i++) {
      const at = Math.min(1, Math.max(last + 0.02, i / (n - 1) + 0.1 * Math.sin(t * 0.2 + i * 1.3 + r.phase)));
      g.addColorStop(Math.min(1, at), look.colours[(i + r.shift) % n]);
      last = at;
    }
    sctx.fillStyle = g;
    sctx.globalAlpha = 1 - Math.pow(1 - r.alpha, 1 / PASSES);
    // The form itself changes: how deep it hangs, where its bulge sits and how fast it ripples all drift.
    const hang = 1 + 0.22 * Math.sin(t * 0.11 + r.phase);
    const skew = 0.7 + 0.3 * Math.sin(t * 0.05 + r.phase * 3);
    const k1 = r.k1 + 1.2 * Math.sin(t * 0.06 + r.phase);
    for (let p = 0; p < PASSES; p++) {
      const offset = (p / (PASSES - 1) - 0.5) * FEATHER;
      sctx.beginPath();
      sctx.moveTo(w + 10, -10);
      for (let s = 0; s <= SAMPLES; s++) {
        const u = s / SAMPLES;
        const bump = Math.pow(Math.sin(Math.PI * Math.pow(u, skew)), 1.1); // 0 at both ends
        const ripple = Math.sin(u * k1 - t * r.speed + r.phase) * 0.6 + Math.sin(u * r.k2 + t * r.speed * 0.7 + r.phase * 2) * 0.4;
        const depth = r.depth * hang * w * bump + r.amp * w * ripple * Math.sqrt(bump) + offset * Math.min(1, bump * 4);
        sctx.lineTo(w - Math.min(w * 0.98, Math.max(0, depth)), u * h);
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

function Wave({ side, at }: WaveSpec) {
  const ref = useRef<HTMLCanvasElement>(null);
  // Chosen after the page loads, never on the server, so the page and its first paint always agree.
  const [look, setLook] = useState<Look | null>(null);
  useEffect(() => setLook(randomLook(at)), [at]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !look) return;
    const small = document.createElement("canvas");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let grain = new Uint8Array(0);
    let t = Math.random() * 40;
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
      draw(canvas, small, grain, look, t);
    };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 40) return; // about 25 frames a second is plenty for a slow wave
      t += (now - last) / 1000 || 0;
      last = now;
      draw(canvas, small, grain, look, t);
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
  }, [look]);

  if (!look) return null;
  // `visible` is the share of the wave that shows. The rest sits off the edge of the page.
  const hidden = `${(1 - look.visible) * 100}%`;
  return (
    <canvas
      ref={ref}
      aria-hidden
      style={{
        top: `${look.top}%`,
        height: `min(${Math.round(look.height * 100)}%, ${Math.round(look.height * 760)}px)`,
        width: `clamp(${Math.round(96 * look.width)}px, ${(24 * look.width).toFixed(1)}vw, ${Math.round(360 * look.width)}px)`,
        translate: `${side === "right" ? "" : "-"}${hidden} -50%`,
      }}
      className={cn("glow-wave absolute dark:opacity-40", side === "right" ? "right-0" : "left-0 -scale-x-100")}
    />
  );
}

export function Glow({ waves, className }: { waves: WaveSpec[]; className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10", className)}>
      {waves.map((wave, i) => (
        <Wave key={i} {...wave} />
      ))}
    </div>
  );
}
