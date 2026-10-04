"use client";

import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { RequireAuth } from "@/components/require-auth";
import { AdminCatalog, CatalogLoading } from "@/components/admin/catalog";

function Content() {
  const { user } = useAuth();
  if (!isManagerOrAdmin(user)) {
    return <p className="p-8 text-sm text-muted-foreground">The catalog is only available to managers and admins.</p>;
  }
  return <AdminCatalog />;
}

export default function CatalogPage() {
  return (
    <RequireAuth fallback={<CatalogLoading />}>
      <Content />
    </RequireAuth>
  );
}
