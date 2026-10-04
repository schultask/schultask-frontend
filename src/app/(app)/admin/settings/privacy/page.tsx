"use client";

import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { RequireAuth } from "@/components/require-auth";
import { AdminPrivacy } from "@/components/admin/settings-privacy";

function Content() {
  const { user } = useAuth();
  if (!isManagerOrAdmin(user)) {
    return <p className="text-sm text-muted-foreground">Settings is only available to managers and admins.</p>;
  }
  return <AdminPrivacy />;
}

export default function Page() {
  return (
    <RequireAuth>
      <Content />
    </RequireAuth>
  );
}
