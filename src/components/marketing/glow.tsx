"use client";

import { useEffect, useState, type CSSProperties } from "react";

// The grainy colour corners from the pitch deck, used as they are. Each wave picks one of the cut-outs at random,
// tilts it a little, sets how far it sticks out past the page edge, and then slowly zooms in and out. Sections only
// say which side and roughly how far down. The pick is made after the page loads, so the server and the browser
// never disagree. Put it as the first child of a section with `relative isolate overflow-hidden`.
// `only` limits which pictures a wave may pick, by id. `pinTop` puts it in the top corner of the section. That is safe
// because every picture fades to clear along its top edge.
export type WaveSpec = { side: "left" | "right"; at: number; only?: string[]; pinTop?: boolean };

// `side` is the edge each picture was cut from. `ratio` is its height over its width.
const ART = [
  { id: "a", src: "/marketing/waves/a.webp", side: "left", ratio: 700 / 720 },
  { id: "b", src: "/marketing/waves/b.webp", side: "right", ratio: 640 / 740 },
  { id: "c", src: "/marketing/waves/c.webp", side: "left", ratio: 900 / 350 },
  { id: "d", src: "/marketing/waves/d.webp", side: "right", ratio: 620 / 470 },
] as const;

type Look = { art: (typeof ART)[number]; tilt: number; zoom: number; offset: number; top: number; seconds: number; delay: number };

const between = (a: number, b: number) => a + Math.random() * (b - a);

function randomLook(at: number, only?: string[]): Look {
  const pool = ART.filter((a) => !only || only.includes(a.id));
  const art = pool[Math.floor(Math.random() * pool.length)];
  const tilt = between(-8, 8);
  // The edge that sits on the page edge swings inward when the picture tilts. Pushing the picture out by that much
  // keeps the edge off screen, plus a little extra so how far it sticks out still varies.
  const swing = (art.ratio / 2) * Math.sin(((Math.abs(tilt) + 5) * Math.PI) / 180);
  return {
    art,
    tilt,
    zoom: between(1.04, 1.1),
    offset: (swing + between(0, 0.06)) * 100,
    top: at + between(-8, 8),
    seconds: between(7, 11),
    delay: -between(0, 8),
  };
}

function Wave({ side, at, only, pinTop }: WaveSpec) {
  const [look, setLook] = useState<Look | null>(null);
  useEffect(() => setLook(randomLook(at, only)), [at, only]);
  if (!look) return null;

  // Pictures are cut for one side. For the other side, mirror them.
  const flip = look.art.side !== side;
  return (
    <div
      className="absolute"
      style={{
        // Never taller than most of the section, and kept far enough from its top and bottom that the picture,
        // zoomed and tilted, stays inside. So the section never cuts it with a straight line.
        "--h": "min(clamp(460px, 52vw, 860px), 70%)",
        top: pinTop ? "calc(var(--h) * 0.54)" : `clamp(calc(var(--h) * 0.68), ${look.top}%, calc(100% - var(--h) * 0.68))`,
        [side]: 0,
        height: "var(--h)",
        aspectRatio: `1 / ${look.art.ratio}`,
        translate: `${side === "right" ? "" : "-"}${look.offset}% -50%`,
      } as CSSProperties}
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
