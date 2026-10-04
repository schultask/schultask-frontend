"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { PageFrame } from "@/components/page-frame";

// `fallback` is the page's own loading view, so the person sees one skeleton from the first paint until the
// page's data arrives, instead of a generic one first and the page's own after it.
export function RequireAuth({ children, fallback }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  if (status !== "authenticated") {
    return (
      fallback ?? (
        <PageFrame>
          <div className="flex flex-col gap-2">
            <div className="skeleton h-9 w-56 rounded" />
            <div className="skeleton h-4 w-80 max-w-full rounded" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-24 rounded-xl" />
            ))}
          </div>
        </PageFrame>
      )
    );
  }

  return <>{children}</>;
}
