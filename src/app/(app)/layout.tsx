import { AuthProvider } from "@/lib/auth-context";
import { AppShellGate } from "@/components/app-shell-gate";

// Everything behind sign-in lives in this group. The public landing page (app/(marketing)) sits
// outside it on purpose: no session provider, no data fetching, no API calls on first load.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AppShellGate>{children}</AppShellGate>
    </AuthProvider>
  );
}
