"use client";

import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { WelcomeLoading } from "@/components/learner/welcome";
import { AdminDashboardLoading } from "@/components/admin/dashboard";

// Which dashboard is coming depends on the role, which is only known once the person is signed in; this
// reads it too, so the loading view matches. Used by the route's loading.tsx and by RequireAuth.
export function DashboardLoading() {
  const { user } = useAuth();
  return isManagerOrAdmin(user) ? <AdminDashboardLoading /> : <WelcomeLoading />;
}
