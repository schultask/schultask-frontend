import type { AuthUser } from "@/types/shared";

// Frontend-only UX gating (hide/show nav, redirect away from /dashboard) —
// the actual security boundary is the backend's `analytics:view_org` CASL
// check, which a learner will hit and get a 403 from regardless of this.
export function isManagerOrAdmin(user: AuthUser | null): boolean {
  return user?.userRoles.some((ur) => ur.role.name === "admin" || ur.role.name === "manager") ?? false;
}

// The same page is "My courses" for admins and managers (who also have a Builder) and "My learning" for
// learners. Tab, page title and the player's back link all read this one name.
export function coursesLabel(user: AuthUser | null): string {
  return isManagerOrAdmin(user) ? "My courses" : "My learning";
}
