"use client";

import { RequireAuth } from "@/components/require-auth";
import { CourseComplete } from "@/components/learner/course-complete";

export default function CourseCompletePage() {
  return (
    <RequireAuth>
      <CourseComplete />
    </RequireAuth>
  );
}
