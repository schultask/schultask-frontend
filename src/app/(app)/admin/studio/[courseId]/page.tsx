"use client";

import { Suspense, use } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { RequireAuth } from "@/components/require-auth";
import { StudioDraftScreen } from "@/components/admin/studio-draft";
import { StudioReviewScreen } from "@/components/admin/studio-review";

// ?job=<id> means a draft is still being written: show the progress screen, which moves on to the review by itself.
function Content({ courseId }: { courseId: string }) {
  const { user } = useAuth();
  const job = useSearchParams().get("job");
  if (!isManagerOrAdmin(user)) return <p className="p-8 text-sm text-muted-foreground">Course Studio is only available to managers and admins.</p>;
  return job ? <StudioDraftScreen courseId={courseId} jobId={job} /> : <StudioReviewScreen courseId={courseId} />;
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
