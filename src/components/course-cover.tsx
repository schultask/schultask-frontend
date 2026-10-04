import { BookOpen, ShieldCheck, Users } from "lucide-react";
import { cn } from "@/lib/utils";

// Figma "Course cover" (node 25:84 and variants): three fixed tones, each a diagonal gradient with one
// large icon centred and the same icon again, bigger and tilted, bleeding off the right edge. The tone
// and icon are chosen from the course id, so a course always gets the same cover. These gradients are
// brand art taken from the design, so they are the same in light and dark.
//
// Real uploaded thumbnails (`thumbnailKey`) are not shown here: the backend serves them behind an
// authenticated endpoint that a plain <img src> cannot call.
const TONES = [
  { from: "rgb(100, 93, 232)", to: "rgb(65, 58, 188)", icon: BookOpen },
  { from: "rgb(222, 153, 71)", to: "rgb(178, 114, 38)", icon: ShieldCheck },
  { from: "rgb(222, 153, 125)", to: "rgb(178, 114, 88)", icon: Users },
] as const;

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = (hash * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(hash);
}

// `thumb` is the small list thumbnail (My learning rows): the same tone with one centred icon and no
// tilted second icon, which would crowd a 128 px tile.
export function CourseCover({ id, className, thumb = false }: { id: string; className?: string; thumb?: boolean }) {
  const tone = TONES[hashString(id) % TONES.length];
  const Icon = tone.icon;
  return (
    <div
      className={cn("relative flex items-center justify-center overflow-hidden", className)}
      style={{ backgroundImage: `linear-gradient(160.71deg, ${tone.from} 14.286%, ${tone.to} 85.714%)` }}
      aria-hidden
    >
      {!thumb && <Icon className="absolute top-11 -right-3 size-20 rotate-8 text-white" strokeWidth={1.25} />}
      <Icon className={cn("relative text-white", thumb ? "size-7" : "size-10")} strokeWidth={1.5} />
    </div>
  );
}
