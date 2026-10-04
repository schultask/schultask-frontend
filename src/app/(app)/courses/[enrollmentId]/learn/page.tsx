"use client";

import { RequireAuth } from "@/components/require-auth";
import { LessonPlayer, PlayerLoading } from "@/components/learner/player/player";

export default function CoursePlayerPage() {
  return (
    <RequireAuth fallback={<PlayerLoading />}>
      <LessonPlayer />
    </RequireAuth>
  );
}
