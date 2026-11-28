"use client";

import { useState } from "react";
import { apiFetch, isApiError } from "@/lib/api";
import type { RequestAttachmentRecord } from "@/lib/types";
import { Alert } from "@/components/ui/Feedback";

export function RequestAttachmentsPanel({
  requestId,
  cycleNumber,
  attachments,
  editable,
  onChange,
}: {
  requestId: number;
  cycleNumber: number;
  attachments: RequestAttachmentRecord[];
  editable: boolean;
  onChange: (attachment: RequestAttachmentRecord | null, removedId?: number) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File | undefined): Promise<void> {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await apiFetch<RequestAttachmentRecord>(
        `/requests/${requestId}/attachments`,
        { method: "POST", body },
      );
      onChange(response.data);
    } catch (caught) {
      setError(
        isApiError(caught)
          ? caught.message
          : "Lampiran gagal diunggah. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove(attachment: RequestAttachmentRecord): Promise<void> {
    setBusy(true);
    setError("");
    try {
      await apiFetch<{ deleted: boolean }>(`/attachments/${attachment.id}`, {
        method: "DELETE",
      });
      onChange(null, attachment.id);
    } catch (caught) {
      setError(
        isApiError(caught)
          ? caught.message
          : "Lampiran gagal dihapus. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 border-2 border-ink bg-surface p-4 sm:p-5">
      <div>
        <h2 className="font-display text-lg font-black">Lampiran</h2>
        <p className="text-xs text-gray-dark">
          Lampiran tersimpan terpisah untuk setiap cycle revisi.
        </p>
      </div>
      {error ? <Alert tone="danger">{error}</Alert> : null}
      {attachments.length ? (
        <ul className="grid gap-2">
          {attachments.map((attachment) => (
            <li
              key={attachment.id}
              className="flex flex-wrap items-center justify-between gap-3 border-2 border-ink p-3"
            >
              <div className="min-w-0">
                <a
                  href={attachment.download_url}
                  className="break-all text-sm font-bold underline"
                  rel="noreferrer"
                >
                  {attachment.original_name}
                </a>
                <p className="text-xs text-gray-dark">
                  Cycle {attachment.cycle_number}
                  {attachment.field_key ? ` · ${attachment.field_key}` : " · Umum"}
                </p>
              </div>
              {editable &&
              attachment.cycle_number === cycleNumber &&
              attachment.field_key === null ? (
                <button
                  type="button"
                  className="min-h-10 border-2 border-ink px-3 text-sm font-bold"
                  disabled={busy}
                  onClick={() => void remove(attachment)}
                >
                  {busy ? "Memproses..." : "Hapus"}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-gray-dark">Belum ada lampiran.</p>
      )}
      {editable ? (
        <div>
          <label
            htmlFor={`general-attachment-${requestId}`}
            className="mb-1 block text-sm font-bold"
          >
            Tambah lampiran umum
          </label>
          <input
            id={`general-attachment-${requestId}`}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.docx,.xlsx"
            disabled={busy}
            onChange={(event) => {
              void upload(event.currentTarget.files?.[0]);
              event.currentTarget.value = "";
            }}
            className="block min-h-11 w-full border-2 border-ink bg-surface p-2 text-sm file:mr-3 file:border-0 file:bg-blue file:px-3 file:py-2 file:font-bold file:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
          />
          <p className="mt-1 text-xs text-gray-dark">
            Maksimum 10 MiB per file, 10 file dan 30 MiB per cycle.
          </p>
        </div>
      ) : null}
    </section>
  );
}
