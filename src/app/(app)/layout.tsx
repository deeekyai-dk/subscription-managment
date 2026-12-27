"use client";

import { AppShell } from "@/components/app/AppShell";
import { WorkspaceProvider } from "@/components/app/Workspace";
import { SLogo } from "@/components/brand";
import { Suspense } from "react";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceProvider
      loading={
        <div className="app-theme flex min-h-screen flex-col items-center justify-center gap-4 bg-lavender">
          <SLogo size={44} className="animate-pulse" />
          <p className="text-[14px] text-ink/60">Loading your workspace…</p>
        </div>
      }
    >
      <AppShell>
        <Suspense fallback={null}>{children}</Suspense>
      </AppShell>
    </WorkspaceProvider>
  );
}
