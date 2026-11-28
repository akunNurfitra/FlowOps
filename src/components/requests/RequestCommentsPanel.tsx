"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, isApiError } from "@/lib/api";
import { Alert } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { FormField, Textarea } from "@/components/ui/FormControls";

type RequestComment = {
  id: number;
  user: { id: number; name: string } | null;
  comment: string;
  created_at: string | null;
};

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

export function RequestCommentsPanel({ requestId }: { requestId: number }) {
  const [comments, setComments] = useState<RequestComment[]>([]);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    try {
      const response = await apiFetch<RequestComment[]>(
        `/requests/${requestId}/comments`,
      );
      setComments(response.data);
      setError(null);
    } catch (caught) {
      setError(caught);
    } finally {
      setLoading(false);
    }
  }, [requestId]);

  useEffect(() => {
    let active = true;
    apiFetch<RequestComment[]>(`/requests/${requestId}/comments`)
      .then((response) => {
        if (!active) return;
        setComments(response.data);
        setError(null);
      })
      .catch((caught: unknown) => {
        if (active) setError(caught);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [requestId]);

  async function submit(): Promise<void> {
    if (!comment.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await apiFetch<RequestComment>(`/requests/${requestId}/comments`, {
        method: "POST",
        body: JSON.stringify({ comment: comment.trim() }),
      });
      setComment("");
      await load();
    } catch (caught) {
      setError(caught);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 border-2 border-ink bg-surface p-4 sm:p-5">
      <div>
        <h2 className="font-display text-lg font-black">Komentar internal</h2>
        <p className="text-xs text-gray-dark">
          Hanya approver yang ditugaskan dan admin berizin yang dapat melihat komentar ini.
        </p>
      </div>
      {error ? (
        <Alert tone="danger">
          {isApiError(error) && error.status === 404
            ? "Komentar internal tidak tersedia untuk akun ini."
            : isApiError(error)
              ? error.message
              : "Komentar gagal dimuat. Periksa koneksi lalu coba lagi."}
        </Alert>
      ) : null}
      {loading ? (
        <p className="text-sm text-gray-dark">Memuat komentar...</p>
      ) : comments.length ? (
        <ul className="grid gap-3">
          {comments.map((item) => (
            <li key={item.id} className="border-2 border-ink p-3">
              <p className="whitespace-pre-wrap break-words text-sm">{item.comment}</p>
              <p className="mt-2 text-xs text-gray-dark">
                {item.user?.name ?? "Pengguna"} · {formatDate(item.created_at)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-gray-dark">Belum ada komentar internal.</p>
      )}
      <FormField label="Tambah komentar internal" htmlFor={`internal-comment-${requestId}`} required>
        <Textarea
          id={`internal-comment-${requestId}`}
          value={comment}
          maxLength={5000}
          disabled={busy}
          onChange={(event) => setComment(event.target.value)}
        />
      </FormField>
      <Button disabled={busy || !comment.trim()} onClick={() => void submit()}>
        {busy ? "Mengirim..." : "Kirim komentar"}
      </Button>
    </section>
  );
}
