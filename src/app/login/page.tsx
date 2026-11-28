"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, isApiError } from "@/lib/api";
import { resetAuthSession } from "@/lib/auth-session";
import { Alert } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { FormField, Input } from "@/components/ui/FormControls";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");

    try {
      const response = await apiFetch<{
        user: { must_change_password: boolean };
      }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      resetAuthSession();
      router.replace(
        response.data.user.must_change_password
          ? "/change-password"
          : "/dashboard",
      );
    } catch (caught) {
      if (isApiError(caught)) {
        setError(caught.message);
      } else {
        setError("Tidak dapat terhubung ke server autentikasi.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-sidebar p-4">
      <section className="w-full max-w-md border-2 border-ink bg-paper p-5 shadow-[6px_6px_0_var(--lime)] sm:p-7">
        <p className="mb-2 text-xs font-black tracking-[0.2em]">FLOWOPS</p>
        <h1 className="font-display text-3xl font-black">Masuk</h1>
        <p className="mt-2 text-sm text-gray-dark">
          Gunakan akun organisasi FlowOps.
        </p>
        <form className="mt-6 space-y-4" onSubmit={submit}>
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <FormField label="Email" htmlFor="email" required>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </FormField>
          <FormField label="Password" htmlFor="password" required>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </FormField>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Memproses..." : "Masuk"}
          </Button>
        </form>
      </section>
    </main>
  );
}
