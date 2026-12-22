"use client";

import Link from "next/link";
import type { CourseModule } from "@/types/shared";
import { useAuth } from "@/lib/auth-context";
import { imagePlaceholder } from "@/lib/image-block";
import { FindPictureButton } from "@/components/picture-picker";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// The empty picture boxes of a course, so an author can fill them one after the other. The AI never fills them.
export type PendingPicture = { blockId: string; moduleId: string; lessonId: string; lessonTitle: string; brief: string; caption: string; wide: boolean };

export function pendingPictures(modules: CourseModule[]): PendingPicture[] {
  return modules.flatMap((m) =>
    m.lessons.flatMap((l) =>
      l.blocks.flatMap((b) => {
        const placeholder = b.type === "image" && !b.contentKey ? imagePlaceholder(b) : null;
        if (!placeholder) return [];
        const json = (b.contentJson ?? {}) as { caption?: string; layout?: string };
        return [{ blockId: b.id, moduleId: m.id, lessonId: l.id, lessonTitle: l.title, brief: placeholder.brief, caption: json.caption ?? "", wide: json.layout !== "left" && json.layout !== "right" }];
      }),
    ),
  );
}

export function PicturesToAdd({ courseId, items, open, onOpenChange, onChanged }: { courseId: string; items: PendingPicture[]; open: boolean; onOpenChange: (v: boolean) => void; onChanged: () => void }) {
  const { authFetch } = useAuth();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Pictures to add</DialogTitle>
          <DialogDescription>Learners do not see these boxes until a picture is there. Find one here, or open the lesson to upload your own.</DialogDescription>
        </DialogHeader>
        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Every picture box has a picture.</p>
        ) : (
          <ul className="flex max-h-[55dvh] flex-col gap-3 overflow-y-auto">
            {items.map((p) => (
              <li key={p.blockId} className="flex flex-col gap-2 rounded-lg border border-border p-3">
                <p className="text-xs font-medium text-muted-foreground">{p.lessonTitle}</p>
                <p className="text-sm text-foreground">{p.brief}</p>
                <div className="flex flex-wrap items-center gap-3">
                  <FindPictureButton
                    query={p.caption || p.brief}
                    wide={p.wide}
                    onPick={async (id) => {
                      await authFetch("/images/pick", { method: "POST", body: { id, moduleId: p.moduleId, lessonId: p.lessonId, blockId: p.blockId } });
                      onChanged();
                    }}
                  />
                  <Link href={`/admin/courses/${courseId}/lessons/${p.lessonId}`} className="text-xs font-medium text-primary hover:underline">
                    Open lesson to upload
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
