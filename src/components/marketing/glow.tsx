"use client";

import { useEffect, useState, type CSSProperties } from "react";

// The grainy colour corners from the pitch deck, used as they are. Each wave picks one of the cut-outs at random,
// tilts it a little, sets how far it sticks out past the page edge, and then slowly zooms in and out. Sections only
// say which side and roughly how far down. The pick is made after the page loads, so the server and the browser
// never disagree. Put it as the first child of a section with `relative isolate overflow-hidden`.
export type WaveSpec = { side: "left" | "right"; at: number };

// `side` is the edge each picture was cut from. `ratio` is its height over its width.
const ART = [
  { src: "/marketing/waves/a.webp", side: "left", ratio: 700 / 720 },
  { src: "/marketing/waves/b.webp", side: "right", ratio: 640 / 740 },
  { src: "/marketing/waves/c.webp", side: "left", ratio: 900 / 350 },
  { src: "/marketing/waves/d.webp", side: "right", ratio: 620 / 470 },
] as const;

type Look = { art: (typeof ART)[number]; tilt: number; zoom: number; offset: number; top: number; seconds: number; delay: number };

const between = (a: number, b: number) => a + Math.random() * (b - a);

function randomLook(at: number): Look {
  const art = ART[Math.floor(Math.random() * ART.length)];
  const tilt = between(-8, 8);
  // The edge that sits on the page edge swings inward when the picture tilts. Pushing the picture out by that much
  // keeps the edge off screen, plus a little extra so how far it sticks out still varies.
  const swing = (art.ratio / 2) * Math.sin(((Math.abs(tilt) + 5) * Math.PI) / 180);
  return {
    art,
    tilt,
    zoom: between(1.14, 1.22),
    offset: (swing + between(0, 0.06)) * 100,
    top: at + between(-8, 8),
    seconds: between(7, 11),
    delay: -between(0, 8),
  };
}

function Wave({ side, at }: WaveSpec) {
  const [look, setLook] = useState<Look | null>(null);
  useEffect(() => setLook(randomLook(at)), [at]);
  if (!look) return null;

  // Pictures are cut for one side. For the other side, mirror them.
  const flip = look.art.side !== side;
  return (
    <div
      className="absolute"
      style={{
        top: `${look.top}%`,
        [side]: 0,
        height: "clamp(460px, 52vw, 860px)",
        aspectRatio: `1 / ${look.art.ratio}`,
        translate: `${side === "right" ? "" : "-"}${look.offset}% -50%`,
      }}
    >
      <div className={flip ? "size-full -scale-x-100" : "size-full"}>
        <div
          className="glow-wave size-full bg-contain bg-no-repeat dark:opacity-40"
          style={
            {
              backgroundImage: `url(${look.art.src})`,
              backgroundPosition: side === "right" ? "right center" : "left center",
              "--tilt": `${look.tilt}deg`,
              "--zoom": look.zoom,
              "--drift": `${look.seconds}s`,
              animationDelay: `0s, ${look.delay}s`,
            } as CSSProperties
          }
        />
      </div>
    </div>
  );
}

export function Glow({ waves, className }: { waves: WaveSpec[]; className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 -z-10 ${className ?? ""}`}>
      {waves.map((w, i) => (
        <Wave key={i} {...w} />
      ))}
    </div>
  );
}
