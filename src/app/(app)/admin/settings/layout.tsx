"use client";

import { RequireAuth } from "@/components/require-auth";
import { SettingsFrame, SettingsSkeleton } from "@/components/admin/settings-parts";

// The frame (top bar, title, tabs) lives here so it stays mounted while moving between the three settings
// pages; only the body below the tabs shows a skeleton and fades in.
export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth
      fallback={
        <SettingsFrame>
          <SettingsSkeleton />
        </SettingsFrame>
      }
    >
      <SettingsFrame>{children}</SettingsFrame>
    </RequireAuth>
  );
}
