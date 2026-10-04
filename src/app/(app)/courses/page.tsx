"use client";

import { RequireAuth } from "@/components/require-auth";
import { MyLearning, MyLearningLoading } from "@/components/learner/my-learning";

export default function CoursesPage() {
  return (
    <RequireAuth fallback={<MyLearningLoading />}>
      <MyLearning />
    </RequireAuth>
  );
}
