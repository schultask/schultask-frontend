import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { ApiError } from "@/lib/api";

type AiJobStatus = { status: string; courseId: string | null; error: string | null };

// Mirrors the backend's GenerateOutlineDto shape (schultask-backend/src/ai/dto/generate-outline.dto.ts)
// — `sections` is the AI Generator page's optional module/lesson brief structure; omitted entirely by
// the AI Authoring page, which only ever sends a transcript as `description`.
export type GenerateOutlineLessonBrief = { title?: string; brief?: string };
export type GenerateOutlineSection = {
  title?: string;
  brief?: string;
  lessons?: GenerateOutlineLessonBrief[];
};
export type GenerateOutlineBody = { description?: string; sections?: GenerateOutlineSection[] };

const POLL_INTERVAL_MS = 1500;

// Extracted from the original /admin/courses/new AI generation flow so the
// AI Generator page and the AI Authoring page can both start a generation
// job against an existing course and poll it to completion without
// duplicating the interval-polling loop.
export function useAiOutlineJob() {
  const { authFetch } = useAuth();
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => void (pollRef.current && clearInterval(pollRef.current)), []);

  function generate(courseId: string, body: GenerateOutlineBody, onDone: () => void) {
    setError(null);
    setGenerating(true);
    authFetch<{ jobId: string }>("/ai/generate-outline", { method: "POST", body: { courseId, ...body } })
      .then(({ jobId }) => {
        pollRef.current = setInterval(async () => {
          try {
            const job = await authFetch<AiJobStatus>(`/ai/jobs/${jobId}`);
            if (job.status === "completed") {
              if (pollRef.current) clearInterval(pollRef.current);
              setGenerating(false);
              onDone();
            } else if (job.status === "failed") {
              if (pollRef.current) clearInterval(pollRef.current);
              setError(job.error ?? "Generation failed. Try again.");
              setGenerating(false);
            }
          } catch {
            if (pollRef.current) clearInterval(pollRef.current);
            setError("Lost track of the generation job. Try again.");
            setGenerating(false);
          }
        }, POLL_INTERVAL_MS);
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : "Couldn't start generation. Try again.");
        setGenerating(false);
      });
  }

  return { generating, error, generate };
}
