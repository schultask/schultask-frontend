"use client";

import { use } from "react";
import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { RequireAuth } from "@/components/require-auth";
import { CourseResponses } from "@/components/admin/course-responses";

function Content({ courseId }: { courseId: string }) {
  const { user } = useAuth();
  if (!isManagerOrAdmin(user)) return <p className="p-8 text-sm text-muted-foreground">Responses are only available to managers and admins.</p>;
  return <CourseResponses courseId={courseId} />;
}

export default function CourseResponsesPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = use(params);
  return (
    <RequireAuth>
      <Content courseId={courseId} />
    </RequireAuth>
  );
}
