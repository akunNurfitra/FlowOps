"use client";

import { AppShell } from "@/components/ui/AppShell";
import { DirectoryManager } from "@/components/admin/DirectoryManager";

export default function DepartmentsPage() {
  return (
    <AppShell title="Departemen">
      <div className="mb-5">
        <h2 className="font-display text-2xl font-black">Departemen</h2>
      </div>
      <DirectoryManager kind="departments" />
    </AppShell>
  );
}
