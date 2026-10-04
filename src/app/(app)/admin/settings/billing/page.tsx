"use client";

import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { RequireAuth } from "@/components/require-auth";
import { AdminBilling } from "@/components/admin/settings-billing";

function Content() {
  const { user } = useAuth();
  if (!isManagerOrAdmin(user)) {
    return <p className="text-sm text-muted-foreground">Settings is only available to managers and admins.</p>;
  }
  return <AdminBilling />;
}

export default function Page() {
  return (
    <RequireAuth>
      <Content />
    </RequireAuth>
  );
}
