"use client";

import { AppShell } from "@/components/ui/AppShell";
import { DirectoryManager } from "@/components/admin/DirectoryManager";

export default function PositionsPage() {
  return (
    <AppShell title="Posisi">
      <div className="mb-5">
        <h2 className="font-display text-2xl font-black">Posisi</h2>
      </div>
      <DirectoryManager kind="positions" />
    </AppShell>
  );
}
