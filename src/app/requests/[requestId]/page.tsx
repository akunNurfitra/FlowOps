"use client";

import { Suspense, use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AppShell, useCurrentProfile } from "@/components/ui/AppShell";
import { Alert, Skeleton } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { FormField, Input, Select, Textarea } from "@/components/ui/FormControls";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Timeline, type TimelineItem } from "@/components/ui/Timeline";
import { RequestFormFields } from "@/components/requests/RequestFormFields";
import { RequestCommentsPanel } from "@/components/requests/RequestCommentsPanel";
import { RequestAttachmentsPanel } from "@/components/requests/RequestAttachmentsPanel";
import { apiFetch, isApiError } from "@/lib/api";
import type { ApiError, RequestRecord, RequestTimelineEntry } from "@/lib/types";
import { useUnsavedChanges } from "@/lib/useUnsavedChanges";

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

function toFieldErrors(error: ApiError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, messages] of Object.entries(error.errors ?? {})) {
    const field = key.startsWith("form_data.") ? key.slice("form_data.".length) : key;
    result[field] = messages[0] ?? error.message;
  }
  return result;
}

function toTimelineItems(entries: RequestTimelineEntry[]): TimelineItem[] {
  return entries.map((entry, index) => ({
    id: `${entry.type}-${entry.cycle_number ?? "request"}-${index}`,
    title: entry.type.replaceAll("_", " "),
    detail: entry.comment || entry.step_name || entry.actor?.name || "Perubahan status request",
    timestamp: formatDate(entry.created_at),
    cycle: entry.cycle_number ?? 1,
    tone: entry.type.includes("revision")
      ? "revision"
      : entry.type.includes("approved") || entry.type.includes("submitted")
        ? "done"
        : "current",
  }));
}

function AdminOverridePanel({
  requestId,
  onComplete,
}: {
  requestId: number;
  onComplete: () => Promise<void>;
}) {
  const [decision, setDecision] = useState<"approve" | "reject">("approve");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(): Promise<void> {
    if (!reason.trim()) return;
    const label = decision === "approve" ? "menyetujui" : "menolak";
    if (!window.confirm(`Konfirmasi override untuk ${label} permintaan ini?`)) {
      return;
    }

    setBusy(true);
    setError("");
    try {
      await apiFetch<RequestRecord>(`/requests/${requestId}/override`, {
        method: "POST",
        body: JSON.stringify({ decision, reason: reason.trim() }),
      });
      setReason("");
      await onComplete();
    } catch (caught) {
      setError(
        isApiError(caught)
          ? caught.message
          : "Override gagal. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 border-2 border-ink bg-paper p-4 sm:p-5">
      <div>
        <h2 className="font-display text-lg font-black">Override administrator</h2>
        <p className="text-xs text-gray-dark">
          Approval aktif akan dibatalkan dan keputusan ini dicatat pada audit.
        </p>
      </div>
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <FormField label="Keputusan" htmlFor={`override-decision-${requestId}`} required>
        <Select
          id={`override-decision-${requestId}`}
          value={decision}
          disabled={busy}
          onChange={(event) =>
            setDecision(event.target.value as "approve" | "reject")
          }
        >
          <option value="approve">Setujui</option>
          <option value="reject">Tolak</option>
        </Select>
      </FormField>
      <FormField label="Alasan override" htmlFor={`override-reason-${requestId}`} required>
        <Textarea
          id={`override-reason-${requestId}`}
          value={reason}
          maxLength={1000}
          disabled={busy}
          onChange={(event) => setReason(event.target.value)}
        />
      </FormField>
      <Button disabled={busy || !reason.trim()} onClick={() => void submit()}>
        {busy ? "Memproses..." : "Terapkan override"}
      </Button>
    </section>
  );
}

function RequestDetailContent({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  const profile = useCurrentProfile();
  const { requestId: rawRequestId } = use(params);
  const requestId = Number(rawRequestId);
  const validRequestId = Number.isInteger(requestId) && requestId > 0;
  const [request, setRequest] = useState<RequestRecord | null>(null);
  const [timeline, setTimeline] = useState<RequestTimelineEntry[]>([]);
  const [title, setTitle] = useState("");
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [original, setOriginal] = useState("");
  const [loading, setLoading] = useState(validRequestId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  const load = useCallback(async () => {
    if (!validRequestId) return;
    try {
      const response = await apiFetch<RequestRecord>(`/requests/${requestId}`);
      const timelineResponse = await apiFetch<RequestTimelineEntry[]>(
        `/requests/${requestId}/timeline`,
      );
      setRequest(response.data);
      setTitle(response.data.title);
      setFormData(response.data.form_data ?? {});
      setOriginal(JSON.stringify({
        title: response.data.title,
        formData: response.data.form_data ?? {},
      }));
      setTimeline(timelineResponse.data);
      setFieldErrors({});
      setError(null);
    } catch (caught) {
      setError(caught);
    } finally {
      setLoading(false);
    }
  }, [requestId, validRequestId]);

  useEffect(() => {
    if (!validRequestId) return;
    let active = true;
    apiFetch<RequestRecord>(`/requests/${requestId}`)
      .then(async (response) => {
        const timelineResponse = await apiFetch<RequestTimelineEntry[]>(
          `/requests/${requestId}/timeline`,
        );
        if (!active) return;
        setRequest(response.data);
        setTitle(response.data.title);
        setFormData(response.data.form_data ?? {});
        setOriginal(JSON.stringify({
          title: response.data.title,
          formData: response.data.form_data ?? {},
        }));
        setTimeline(timelineResponse.data);
        setFieldErrors({});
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
  }, [requestId, validRequestId]);

  const current = JSON.stringify({ title, formData });
  const dirty = Boolean(request && current !== original);
  useUnsavedChanges(dirty && !busy);

  const editable = request
    ? request.status === "draft" || request.status === "revision_required"
    : false;
  const canCancel = request
    ? ["draft", "pending_approval", "revision_required"].includes(request.status)
    : false;
  const schema = request?.form_schema_snapshot;
  const formattedTimeline = useMemo(() => toTimelineItems(timeline), [timeline]);

  async function save(): Promise<boolean> {
    if (!request) return false;
    setBusy(true);
    setError(null);
    setNotice("");
    setFieldErrors({});
    try {
      const response = await apiFetch<RequestRecord>(`/requests/${request.id}`, {
        method: "PATCH",
        body: JSON.stringify({ title, form_data: formData }),
      });
      setRequest(response.data);
      setTitle(response.data.title);
      setFormData(response.data.form_data ?? {});
      setOriginal(JSON.stringify({
        title: response.data.title,
        formData: response.data.form_data ?? {},
      }));
      return true;
    } catch (caught) {
      if (isApiError(caught) && caught.status === 409) {
        await load();
        setNotice("Status request berubah. Data terbaru sudah dimuat ulang.");
      } else if (isApiError(caught) && caught.status === 422) {
        setFieldErrors(toFieldErrors(caught));
        setError(caught);
      } else {
        setError(caught);
      }
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submitRequest(): Promise<void> {
    if (!request) return;
    setBusy(true);
    setError(null);
    setNotice("");
    setFieldErrors({});
    try {
      const saved = await apiFetch<RequestRecord>(`/requests/${request.id}`, {
        method: "PATCH",
        body: JSON.stringify({ title, form_data: formData }),
      });
      const endpoint = request.status === "draft" ? "submit" : "resubmit";
      await apiFetch<RequestRecord>(`/requests/${request.id}/${endpoint}`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      setRequest(saved.data);
      await load();
    } catch (caught) {
      if (isApiError(caught) && caught.status === 409) {
        await load();
        setNotice("Status request berubah. Data terbaru sudah dimuat ulang.");
      } else if (isApiError(caught) && caught.status === 422) {
        setFieldErrors(toFieldErrors(caught));
        setError(caught);
      } else {
        setError(caught);
      }
    } finally {
      setBusy(false);
    }
  }

  async function cancelRequest(): Promise<void> {
    if (!request || !cancelReason.trim()) return;
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      const response = await apiFetch<RequestRecord>(`/requests/${request.id}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason: cancelReason.trim() }),
      });
      setRequest(response.data);
      setCancelOpen(false);
      setCancelReason("");
      await load();
    } catch (caught) {
      if (isApiError(caught) && caught.status === 409) {
        await load();
        setNotice("Status request berubah. Data terbaru sudah dimuat ulang.");
        setCancelOpen(false);
      } else {
        setError(caught);
      }
    } finally {
      setBusy(false);
    }
  }

  const errorMessage =
    isApiError(error) && error.status === 403
      ? "Anda tidak memiliki izin untuk melihat atau mengubah request ini."
      : isApiError(error) && error.status === 404
        ? "Request tidak ditemukan atau tidak dapat diakses."
        : isApiError(error)
          ? error.message
          : "Koneksi ke server gagal. Periksa jaringan lalu coba lagi.";

  return (
    <AppShell title="Detail Permintaan">
      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : error && !request ? (
        <Alert tone="danger">{errorMessage}</Alert>
      ) : !request ? (
        <Alert tone="danger">Request tidak ditemukan.</Alert>
      ) : (
        <>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-5">
            <section className="border-2 border-ink bg-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-all text-xs font-bold text-gray-dark tabular">
                    {request.request_number ?? "Draft"}
                  </p>
                  {editable ? (
                    <FormField
                      label="Judul permintaan"
                      htmlFor="request-title"
                      required
                      error={fieldErrors.title}
                    >
                      <Input
                        id="request-title"
                        value={title}
                        maxLength={200}
                        onChange={(event) => setTitle(event.target.value)}
                        aria-invalid={Boolean(fieldErrors.title)}
                      />
                    </FormField>
                  ) : (
                    <h2 className="mt-1 break-words font-display text-2xl font-black">
                      {request.title}
                    </h2>
                  )}
                </div>
                <StatusBadge status={request.status} />
              </div>
              <dl className="mt-5 grid gap-4 border-t-2 border-ink pt-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-bold text-gray-dark">Jenis</dt>
                  <dd className="mt-1 text-sm">{request.request_type?.name ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold text-gray-dark">Cycle aktif</dt>
                  <dd className="mt-1 text-sm tabular">{request.current_cycle ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold text-gray-dark">Dibuat</dt>
                  <dd className="mt-1 text-sm">{formatDate(request.created_at)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold text-gray-dark">Diajukan</dt>
                  <dd className="mt-1 text-sm">{formatDate(request.submitted_at)}</dd>
                </div>
              </dl>
            </section>

            {error ? <Alert tone="danger">{errorMessage}</Alert> : null}
            {notice ? <Alert>{notice}</Alert> : null}

            {schema ? (
              <section className="border-2 border-ink bg-surface p-4 sm:p-5">
                <h2 className="mb-1 font-display text-lg font-black">
                  Data form snapshot
                </h2>
                <p className="mb-4 text-xs text-gray-dark">
                  {request.current_cycle
                    ? `Schema yang dipakai cycle ${request.current_cycle}.`
                    : "Schema aktif untuk draft ini."}
                </p>
                <RequestFormFields
                  schema={schema}
                  values={formData}
                  onChange={(key, value) =>
                    setFormData((previous) => ({ ...previous, [key]: value }))
                  }
                  errors={fieldErrors}
                  disabled={!editable || busy}
                  idPrefix="request-detail"
                  requestId={request.id}
                  cycleNumber={
                    request.status === "revision_required"
                      ? (request.current_cycle ?? 0) + 1
                      : request.current_cycle ?? 1
                  }
                  attachments={request.attachments}
                  onAttachmentChange={(attachment, fieldKey) => {
                    setRequest((previous) =>
                      previous
                        ? {
                            ...previous,
                            attachments: [
                              ...(previous.attachments ?? []).filter(
                                (item) =>
                                  item.field_key !== fieldKey ||
                                  item.cycle_number !==
                                    (request.status === "revision_required"
                                      ? (request.current_cycle ?? 0) + 1
                                      : request.current_cycle ?? 1),
                              ),
                              ...(attachment ? [attachment] : []),
                            ],
                          }
                        : previous,
                    );
                  }}
                />
              </section>
            ) : null}
            {request.attachments ? (
              <RequestAttachmentsPanel
                requestId={request.id}
                cycleNumber={
                  request.status === "revision_required"
                    ? (request.current_cycle ?? 0) + 1
                    : request.current_cycle ?? 1
                }
                attachments={request.attachments}
                editable={editable && !busy}
                onChange={(attachment, removedId) => {
                  setRequest((previous) =>
                    previous
                      ? {
                          ...previous,
                          attachments: [
                            ...(previous.attachments ?? []).filter(
                              (item) => item.id !== (attachment?.id ?? removedId),
                            ),
                            ...(attachment ? [attachment] : []),
                          ],
                        }
                      : previous,
                  );
                }}
              />
            ) : null}

            {editable ? (
              <div className="flex flex-wrap gap-3">
                <Button disabled={busy || !dirty} onClick={() => void save()}>
                  {busy ? "Menyimpan..." : "Simpan perubahan"}
                </Button>
                <Button disabled={busy} onClick={() => void submitRequest()}>
                  {busy
                    ? "Mengirim..."
                    : request.status === "draft"
                      ? "Ajukan permintaan"
                      : "Ajukan ulang"}
                </Button>
              </div>
            ) : null}

            {canCancel ? (
              <Button variant="danger" disabled={busy} onClick={() => setCancelOpen(true)}>
                Batalkan permintaan
              </Button>
            ) : null}

            <Link
              href="/requests"
              className="inline-block text-sm font-bold underline decoration-2 underline-offset-4"
            >
              Kembali ke permintaan saya
            </Link>
          </div>

          <aside className="border-2 border-ink bg-surface p-4 sm:p-5">
            <h2 className="mb-5 font-display text-lg font-black">Riwayat request</h2>
            {formattedTimeline.length ? (
              <Timeline items={formattedTimeline} />
            ) : (
              <p className="text-sm text-gray-dark">Belum ada aktivitas.</p>
            )}
          </aside>
        </div>
        {profile?.permissions.includes("requests.comments.manage") ||
        profile?.permissions.includes("approvals.inbox.view") ? (
          <RequestCommentsPanel requestId={request.id} />
        ) : null}
        {profile?.permissions.includes("requests.override") &&
        request.status === "pending_approval" ? (
          <AdminOverridePanel requestId={request.id} onComplete={load} />
        ) : null}
        </>
      )}

      <Dialog
        open={cancelOpen}
        title="Batalkan permintaan"
        description="Alasan pembatalan akan dicatat pada histori."
        onClose={() => {
          if (!busy) setCancelOpen(false);
        }}
      >
        <FormField label="Alasan pembatalan" htmlFor="cancel-reason" required>
          <Textarea
            id="cancel-reason"
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
            aria-invalid={!cancelReason.trim()}
          />
        </FormField>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" disabled={busy} onClick={() => setCancelOpen(false)}>
            Kembali
          </Button>
          <Button
            variant="danger"
            disabled={busy || !cancelReason.trim()}
            onClick={() => void cancelRequest()}
          >
            {busy ? "Membatalkan..." : "Konfirmasi pembatalan"}
          </Button>
        </div>
      </Dialog>
    </AppShell>
  );
}

export default function RequestDetailPage({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <AppShell title="Detail Permintaan">
          <Skeleton className="h-72 w-full" />
        </AppShell>
      }
    >
      <RequestDetailContent params={params} />
    </Suspense>
  );
}
