"use client";

import type { ReactNode } from "react";
import { useAuthGuard } from "@/lib/auth";
import { Skeleton } from "@/components/ui/Feedback";

export function AuthGuard({ children }: { children: ReactNode }) {
  const { loading, unauthorized } = useAuthGuard();

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-paper p-4">
        <Skeleton className="h-24 w-full max-w-md" />
      </main>
    );
  }

  if (unauthorized) return null;
  return <>{children}</>;
}
