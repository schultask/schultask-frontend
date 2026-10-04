"use client";

import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { RequireAuth } from "@/components/require-auth";
import { DashboardLoading } from "@/components/dashboard-loading";
import { LearnerWelcome } from "@/components/learner/welcome";
import { AdminDashboard } from "@/components/admin/dashboard";

function DashboardContent() {
  const { user } = useAuth();
  return isManagerOrAdmin(user) ? <AdminDashboard /> : <LearnerWelcome />;
}

export default function DashboardPage() {
  return (
    <RequireAuth fallback={<DashboardLoading />}>
      <DashboardContent />
    </RequireAuth>
  );
}
