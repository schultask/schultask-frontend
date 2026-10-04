"use client";

import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { RequireAuth } from "@/components/require-auth";
import { StudioHomeScreen } from "@/components/admin/studio-home";

function Content() {
  const { user } = useAuth();
  if (!isManagerOrAdmin(user)) return <p className="p-8 text-sm text-muted-foreground">Course Studio is only available to managers and admins.</p>;
  return <StudioHomeScreen />;
}

export default function StudioPage() {
  return (
    <RequireAuth>
      <Content />
    </RequireAuth>
  );
}
