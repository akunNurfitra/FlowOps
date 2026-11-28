"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { apiFetch, isApiError } from "@/lib/api";
import { Button } from "@/components/ui/Button";

type Props = {
  className?: string;
  iconOnly?: boolean;
};

export function LogoutButton({ className = "", iconOnly = false }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function logout(): Promise<void> {
    if (busy) return;
    setBusy(true);
    setError("");

    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch (caught) {
      setError(
        isApiError(caught)
          ? caught.message
          : "Tidak dapat keluar. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={className}>
      <Button
        type="button"
        variant="secondary"
        className="w-full"
        icon={<LogOut aria-hidden="true" className="size-4" />}
        onClick={logout}
        disabled={busy}
        aria-label="Keluar"
        title={iconOnly ? "Keluar" : undefined}
      >
        {iconOnly ? <span className="sr-only">Keluar</span> : busy ? "Keluar..." : "Keluar"}
      </Button>
      {error ? (
        <p className="mt-2 text-xs font-bold text-red-text" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
