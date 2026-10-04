"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { ApiError } from "@/lib/api";
import { RequireAuth } from "@/components/require-auth";
import { BuilderHeaderBar } from "@/components/builder-header-bar";
import { BuilderBreadcrumb } from "@/components/builder-breadcrumb";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Course = { id: string };

// AI generation is no longer a fork here — it lives inside the builder
// itself now ("AI Generator" / "AI Authoring" cards on
// /admin/courses/[courseId]), reachable any time a course exists, not just
// at creation. Every course starts the same way: a title, into the builder.
function NewCourseContent() {
  const { authFetch } = useAuth();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const course = await authFetch<Course>("/courses", { method: "POST", body: { title, description } });
      router.push(`/admin/courses/${course.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't create the course. Try again.");
      setCreating(false);
    }
  }

  return (
      <div className="flex flex-1 flex-col">
        <BuilderHeaderBar>
          <BuilderBreadcrumb trail={[{ label: "New course" }]} />
        </BuilderHeaderBar>

        <main className="mx-auto flex w-full max-w-lg flex-1 flex-col px-6 py-16">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">New course</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Give it a title to start — you can build it manually or hand it to AI Course Studio/Authoring
            once you&rsquo;re inside.
          </p>

          <Card className="mt-6">
            <CardContent>
              <form onSubmit={handleCreate} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    disabled={creating}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={creating}
                    placeholder="What should this course cover? Optional — helps AI Course Studio later if you use it."
                  />
                </div>

                {error && <p className="text-sm text-destructive">{error}</p>}

                <Button type="submit" disabled={creating || !title} className="mt-2">
                  {creating ? "Creating…" : "Create course"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </main>
      </div>
  );
}

function NoAccess() {
  return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-sm font-medium text-foreground">This page is for admins and managers</p>
        <Link href="/courses" className="text-sm text-primary hover:underline">
          Go to my courses
        </Link>
      </div>
  );
}

export default function NewCoursePage() {
  return (
    <RequireAuth>
      <RoleGate />
    </RequireAuth>
  );
}

function RoleGate() {
  const { user } = useAuth();
  return isManagerOrAdmin(user) ? <NewCourseContent /> : <NoAccess />;
}
