"use client";

import { useEffect, useState } from "react";
import type { AssignmentTarget, EnrollmentWithCourseDetail } from "@/types/shared";
import type { EnrollmentSummary, LearnerCourseView } from "@/types/proposed";
import { useAuth } from "@/lib/auth-context";
import { normalizeCourseView } from "@/lib/learner-data";

/**
 * Loads the learner's view of one course. The URL may carry the enrollment id or the course id
 * (email links use the course id); `view.id` is always the enrollment id.
 */
export function useLearnerCourse(param: string) {
  const { authFetch } = useAuth();
  const [view, setView] = useState<LearnerCourseView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    (async () => {
      const mine = await authFetch<EnrollmentSummary[]>("/enrollments/me").catch(() => []);
      const id = mine.find((e) => e.id === param || e.courseId === param)?.id ?? param;
      const [raw, assignments] = await Promise.all([
        authFetch<EnrollmentWithCourseDetail | LearnerCourseView>(`/enrollments/${id}/course`),
        authFetch<AssignmentTarget[]>("/assignments/me").catch(() => []),
      ]);
      if (current) setView(normalizeCourseView(raw, assignments));
    })().catch(() => current && setError("Couldn't load this course. It may not be assigned to you."));
    return () => {
      current = false;
    };
  }, [authFetch, param, attempt]);

  const retry = () => {
    setError(null);
    setView(null);
    setAttempt((n) => n + 1);
  };

  return { view, setView, error, retry };
}
