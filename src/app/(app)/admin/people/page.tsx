"use client";

import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { RequireAuth } from "@/components/require-auth";
import { AdminPeople, PeopleLoading } from "@/components/admin/people";

function Content() {
  const { user } = useAuth();
  if (!isManagerOrAdmin(user)) {
    return <p className="p-8 text-sm text-muted-foreground">People is only available to managers and admins.</p>;
  }
  return <AdminPeople />;
}

export default function PeoplePage() {
  return (
    <RequireAuth fallback={<PeopleLoading />}>
      <Content />
    </RequireAuth>
  );
}
