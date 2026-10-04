"use client";

import { RequireAuth } from "@/components/require-auth";
import { CourseDetails } from "@/components/learner/course-details";

export default function CourseDetailsPage() {
  return (
    <RequireAuth>
      <CourseDetails />
    </RequireAuth>
  );
}
