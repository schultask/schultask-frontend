"use client";

import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { RequireAuth } from "@/components/require-auth";
import { AdminAnalytics, AnalyticsLoading } from "@/components/admin/analytics";

function AnalyticsContent() {
  const { user } = useAuth();
  if (!isManagerOrAdmin(user)) {
    return <p className="p-8 text-sm text-muted-foreground">Analytics is only available to managers and admins.</p>;
  }
  return <AdminAnalytics />;
}

export default function AnalyticsPage() {
  return (
    <RequireAuth fallback={<AnalyticsLoading />}>
      <AnalyticsContent />
    </RequireAuth>
  );
}
