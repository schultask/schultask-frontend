"use client";

import { Suspense, use, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { RequireAuth } from "@/components/require-auth";
import { StudioDraftScreen } from "@/components/admin/studio-draft";
import { StudioReviewScreen } from "@/components/admin/studio-review";
import { CourseBlocked } from "@/components/admin/course-lock";
import type { Course } from "@/types/shared";

// ?job=<id> means a draft is still being written: show the progress screen, which moves on to the review by itself.
function Content({ courseId }: { courseId: string }) {
  const { user } = useAuth();
  const job = useSearchParams().get("job");
  if (!isManagerOrAdmin(user)) return <p className="p-8 text-sm text-muted-foreground">The AI author is only available to managers and admins.</p>;
  return job ? <StudioDraftScreen courseId={courseId} jobId={job} /> : <DraftOnly courseId={courseId} />;
}

// The review screen is part of the AI author, so it opens for drafts only. Checked once: publishing from it stays on screen.
function DraftOnly({ courseId }: { courseId: string }) {
  const { authFetch } = useAuth();
  const [course, setCourse] = useState<Course | null | undefined>(undefined);
  useEffect(() => {
    // A course that cannot be read is left to the review screen, which shows its own error.
    authFetch<Course>(`/courses/${courseId}`).then(setCourse).catch(() => setCourse(null));
  }, [authFetch, courseId]);
  if (course === undefined) return <div className="m-8 h-40 skeleton rounded-xl" />;
  if (course && (course.status !== "draft" || course.learnerStartedAt)) return <CourseBlocked course={course} />;
  return <StudioReviewScreen courseId={courseId} />;
}

export default function StudioCoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = use(params);
  return (
    <RequireAuth>
      <Suspense fallback={null}>
        <Content courseId={courseId} />
      </Suspense>
    </RequireAuth>
  );
}
