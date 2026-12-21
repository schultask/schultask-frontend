import { ImageIcon } from "lucide-react";
import type { ImagePlaceholder as Placeholder } from "@/lib/image-block";

// A dummy picture box in the shape of the real one. It tells the author what to add. The CSS aspect ratio
// is "16 / 9" for a ratio of 16:9, so the real picture will fit the space without moving the text.
export function ImagePlaceholder({ placeholder, caption, hint, hero }: { placeholder: Placeholder; caption?: string; hint?: string; hero?: boolean }) {
  return (
    <figure className="flex flex-col gap-2">
      <div
        className={`flex w-full flex-col items-center justify-center gap-2 ${hero ? "rounded-2xl" : "rounded-xl"} border-2 border-dashed border-border bg-muted/40 p-6 text-center`}
        style={{ aspectRatio: placeholder.ratio.replace(":", " / ") }}
      >
        <ImageIcon className="size-8 text-muted-foreground" aria-hidden />
        <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
          Picture to add · {placeholder.ratio}
        </p>
        <p className="max-w-md text-sm text-foreground">{placeholder.brief}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {caption && <figcaption className="text-sm text-muted-foreground">{caption}</figcaption>}
    </figure>
  );
}
