"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Course } from "@/types/shared";
import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { RequireAuth } from "@/components/require-auth";
import { PageFrame, Reveal } from "@/components/page-frame";
import { CardGridSkeleton } from "@/components/skeletons";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CourseCover } from "@/components/course-cover";
import { Plus, Sparkles } from "lucide-react";

function BuilderHead({ actions }: { actions: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
      <div className="flex flex-col gap-0.5">
        <h1 className="text-2xl font-semibold text-foreground">Course builder</h1>
        <p className="text-sm text-muted-foreground">Every course in your org, draft or published.</p>
      </div>
      {actions}
    </header>
  );
}

// Same view the page shows while its data loads; also the route's loading.tsx and the sign-in gap.
function BuilderLoading() {
  return (
    <PageFrame className="gap-6">
      <BuilderHead
        actions={
          <div className="flex gap-2">
            <Button variant="outline" disabled>
              <Sparkles />
              Course Studio
            </Button>
            <Button disabled>
              <Plus />
              New course
            </Button>
          </div>
        }
      />
      <CardGridSkeleton />
    </PageFrame>
  );
}

function BuilderContent() {
  const { authFetch } = useAuth();
  const router = useRouter();
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    authFetch<Course[]>("/courses")
      .then(setCourses)
      .catch(() => setError("Couldn't load courses. Try refreshing the page."));
  }, [authFetch]);

  return (
    <PageFrame className="gap-6">
      <BuilderHead
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => router.push("/admin/studio")}>
              <Sparkles />
              Course Studio
            </Button>
            <Button onClick={() => router.push("/admin/courses/new")}>
              <Plus />
              New course
            </Button>
          </div>
        }
      />

      {error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : (
        <Reveal ready={courses !== null} skeleton={<CardGridSkeleton />}>
          {courses && courses.length === 0 && (
            <Card className="flex flex-col items-center gap-2 p-10 text-center">
              <p className="text-sm font-medium text-foreground">No courses yet</p>
              <p className="text-sm text-muted-foreground">Create one manually, or generate a draft with AI.</p>
              <Button className="mt-2" onClick={() => router.push("/admin/courses/new")}>
                <Plus />
                New course
              </Button>
            </Card>
          )}

          {courses && courses.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((course) => (
                <Link key={course.id} href={`/admin/courses/${course.id}`}>
                  <Card className="cursor-pointer overflow-hidden py-0 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md active:scale-[0.99]">
                    <CourseCover id={course.id} className="flex h-28 w-full items-center justify-center" />
                    <div className="flex flex-col gap-2 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="line-clamp-1 text-sm font-medium text-foreground">{course.title}</h3>
                        <StatusBadge status={course.status}>{course.status}</StatusBadge>
                      </div>
                      {course.aiGenerated && (
                        <Badge variant="outline" className="w-fit border-primary/30 bg-primary/10 text-primary">
                          AI generated
                        </Badge>
                      )}
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </Reveal>
      )}
    </PageFrame>
  );
}

function NoAccess() {
  return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-sm font-medium text-foreground">This page is for admins and managers</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          You don&rsquo;t have access to the course builder. Head back to your courses instead.
        </p>
        <Link href="/courses" className="text-sm text-primary hover:underline">
          Go to my courses
        </Link>
      </div>
  );
}

export default function AdminCoursesPage() {
  return (
    <RequireAuth fallback={<BuilderLoading />}>
      <RoleGate />
    </RequireAuth>
  );
}

function RoleGate() {
  const { user } = useAuth();
  return isManagerOrAdmin(user) ? <BuilderContent /> : <NoAccess />;
}
