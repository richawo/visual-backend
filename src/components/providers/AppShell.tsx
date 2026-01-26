"use client";

import { type ReactNode } from "react";
import { AuroraBackground } from "@/components/background/AuroraBackground";
import { PageTransitionProvider } from "./PageTransitionProvider";

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <PageTransitionProvider>
      {/* Persistent background across all pages */}
      <AuroraBackground />
      {children}
    </PageTransitionProvider>
  );
}
