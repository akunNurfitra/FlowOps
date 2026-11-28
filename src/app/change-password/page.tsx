"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, isApiError } from "@/lib/api";
import { resetAuthSession } from "@/lib/auth-session";
import { Alert } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { FormField, Input } from "@/components/ui/FormControls";
import { LogoutButton } from "@/components/auth/LogoutButton";

export default function ChangePasswordPage() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await apiFetch("/auth/password/change", {
        method: "POST",
        body: JSON.stringify({
          current_password: currentPassword,
          password,
          password_confirmation: confirmation,
        }),
      });
      resetAuthSession();
      setSuccess("Password berhasil diganti.");
      router.replace("/dashboard");
    } catch (caught) {
      setError(
        isApiError(caught)
          ? caught.message
          : "Password gagal diganti. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-sidebar p-4">
      <section className="w-full max-w-lg border-2 border-ink bg-paper p-5 shadow-[6px_6px_0_var(--lime)] sm:p-7">
        <p className="mb-2 text-xs font-black tracking-[0.2em]">FLOWOPS</p>
        <h1 className="font-display text-3xl font-black">Ganti password</h1>
        <p className="mt-2 text-sm text-gray-dark">
          Gunakan minimal 12 karakter dengan huruf besar, huruf kecil, angka,
          dan simbol.
        </p>
        <form className="mt-6 space-y-4" onSubmit={submit}>
          {error ? <Alert tone="danger">{error}</Alert> : null}
          {success ? <Alert>{success}</Alert> : null}
          <FormField label="Password saat ini" htmlFor="current-password" required>
            <Input
              id="current-password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
            />
          </FormField>
          <FormField label="Password baru" htmlFor="new-password" required>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </FormField>
          <FormField
            label="Konfirmasi password baru"
            htmlFor="password-confirmation"
            required
          >
            <Input
              id="password-confirmation"
              type="password"
              autoComplete="new-password"
              minLength={12}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              required
            />
          </FormField>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Menyimpan..." : "Simpan password baru"}
          </Button>
        </form>
        <LogoutButton className="mt-4" />
      </section>
    </main>
  );
}
