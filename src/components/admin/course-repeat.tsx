"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

// How often learners who were assigned this course must do it again (FA3.1.5). Empty means never.
export function CourseRepeat({ courseId, months }: { courseId: string; months: number | null }) {
  const { authFetch } = useAuth();
  const [value, setValue] = useState(months === null ? "" : String(months));
  const [saved, setSaved] = useState(months);
  const [problem, setProblem] = useState<string | null>(null);

  async function save() {
    const next = value.trim() === "" ? null : Number(value);
    if (next !== null && (!Number.isInteger(next) || next < 1 || next > 120)) {
      setProblem("Enter a whole number from 1 to 120, or leave it empty.");
      return;
    }
    setProblem(null);
    if (next === saved) return;
    try {
      await authFetch(`/courses/${courseId}`, { method: "PATCH", body: { repeatEveryMonths: next } });
      setSaved(next);
    } catch {
      setProblem("Not saved. Try again.");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Repeat</CardTitle>
        <CardDescription>Assigned learners start this course again this many months after they finish it. Their old certificate stays on record.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <label htmlFor="repeat-months" className="text-xs font-medium text-muted-foreground">
          Repeat every (months)
        </label>
        <Input id="repeat-months" inputMode="numeric" placeholder="Never" value={value} onChange={(e) => setValue(e.target.value)} onBlur={() => void save()} aria-invalid={problem !== null} />
        {problem && (
          <p role="alert" className="text-xs text-destructive">
            {problem}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
