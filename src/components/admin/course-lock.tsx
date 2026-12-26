"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, Lock, Pencil } from "lucide-react";
import type { Course } from "@/types/shared";
import { useAuth } from "@/lib/auth-context";
import { ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export const LOCKED_MESSAGE = "You cannot edit this course because learners have started it. Make a copy to change it.";

// A new draft with the same content. It opens in the course builder.
export function CopyCourseButton({ courseId }: { courseId: string }) {
  const { authFetch } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function copy() {
    setBusy(true);
    setError(null);
    try {
      const created = await authFetch<Course>(`/courses/${courseId}/copy`, { method: "POST" });
      router.push(`/admin/courses/${created.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "The course was not copied. Try again.");
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button disabled={busy} onClick={copy}>
        <Copy />
        {busy ? "Copying…" : "Make a copy"}
      </Button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

export function LockedEditButton({ courseId }: { courseId: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm">
          <Pencil />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editing is not possible</DialogTitle>
          <DialogDescription>{LOCKED_MESSAGE}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <CopyCourseButton courseId={courseId} />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Shown in place of an editing screen that this course does not allow.
export function CourseBlocked({ course }: { course: Course }) {
  const locked = Boolean(course.learnerStartedAt);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <Lock className="size-6 text-muted-foreground" />
      <p className="max-w-md text-sm text-foreground">{locked ? LOCKED_MESSAGE : "The AI author works on draft courses only."}</p>
      {locked && <CopyCourseButton courseId={course.id} />}
      <Link href={`/admin/courses/${course.id}`} className="text-sm text-primary hover:underline">
        Back to course
      </Link>
    </div>
  );
}
