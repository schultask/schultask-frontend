"use client";

import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { RequireAuth } from "@/components/require-auth";
import { AdminAssignments, AssignmentsLoading } from "@/components/admin/assignments";

function Content() {
  const { user } = useAuth();
  if (!isManagerOrAdmin(user)) {
    return <p className="p-8 text-sm text-muted-foreground">Assignments is only available to managers and admins.</p>;
  }
  return <AdminAssignments />;
}

export default function AssignmentsPage() {
  return (
    <RequireAuth fallback={<AssignmentsLoading />}>
      <Content />
    </RequireAuth>
  );
}
