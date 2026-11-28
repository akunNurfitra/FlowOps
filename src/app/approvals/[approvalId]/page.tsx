"use client";

import { Suspense, use, useCallback, useEffect, useState } from "react";
import { AppShell, useCurrentProfile } from "@/components/ui/AppShell";
import { Alert, Skeleton } from "@/components/ui/Feedback";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Timeline, type TimelineItem } from "@/components/ui/Timeline";
import { DecisionPanel } from "@/components/approvals/DecisionPanel";
import { RequestFormFields } from "@/components/requests/RequestFormFields";
import { RequestCommentsPanel } from "@/components/requests/RequestCommentsPanel";
import { RequestAttachmentsPanel } from "@/components/requests/RequestAttachmentsPanel";
import { Button } from "@/components/ui/Button";
import { FormField, Select, Textarea } from "@/components/ui/FormControls";
import { apiFetch, isApiError } from "@/lib/api";
import type { ApprovalDetail, RequestTimelineEntry, UserListItem } from "@/lib/types";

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

function timelineItems(entries: RequestTimelineEntry[]): TimelineItem[] {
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

function ApprovalReassignPanel({
  approvalId,
  requesterId,
  onComplete,
}: {
  approvalId: number;
  requesterId: number;
  onComplete: () => Promise<void>;
}) {
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [approverId, setApproverId] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch<UserListItem[]>("/users?per_page=100")
      .then((response) => {
        if (!active) return;
        const activeUsers = response.data.filter(
          (user) => user.status === "active" && user.id !== requesterId,
        );
        setUsers(activeUsers);
        setApproverId(String(activeUsers[0]?.id ?? ""));
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(
            isApiError(caught)
              ? caught.message
              : "Daftar approver gagal dimuat.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [requesterId]);

  async function submit(): Promise<void> {
    if (!approverId || !reason.trim()) return;
    if (!window.confirm("Tugaskan approval ini kepada approver yang dipilih?")) {
      return;
    }

    setBusy(true);
    setError("");
    try {
      await apiFetch(`/approvals/${approvalId}/reassign`, {
        method: "POST",
        body: JSON.stringify({
          approver_id: Number(approverId),
          reason: reason.trim(),
        }),
      });
      setReason("");
      await onComplete();
    } catch (caught) {
      setError(
        isApiError(caught) && caught.status === 409
          ? "Approval sudah berubah; data terbaru dimuat ulang."
          : isApiError(caught)
            ? caught.message
            : "Reassign gagal. Periksa koneksi lalu coba lagi.",
      );
      if (isApiError(caught) && caught.status === 409) {
        await onComplete();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-4 space-y-3 border-2 border-ink bg-paper p-4">
      <h2 className="font-display text-lg font-black">Tugaskan ulang</h2>
      {error ? <Alert tone="danger">{error}</Alert> : null}
      {loading ? (
        <p className="text-sm text-gray-dark">Memuat daftar pengguna...</p>
      ) : (
        <>
          <FormField label="Approver baru" htmlFor={`reassign-${approvalId}`} required>
            <Select
              id={`reassign-${approvalId}`}
              value={approverId}
              disabled={busy || !users.length}
              onChange={(event) => setApproverId(event.target.value)}
            >
              <option value="">Pilih approver</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name} — {user.email}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Alasan" htmlFor={`reassign-reason-${approvalId}`} required>
            <Textarea
              id={`reassign-reason-${approvalId}`}
              value={reason}
              maxLength={1000}
              disabled={busy}
              onChange={(event) => setReason(event.target.value)}
            />
          </FormField>
          <Button
            variant="secondary"
            disabled={busy || loading || !approverId || !reason.trim()}
            onClick={() => void submit()}
          >
            {busy ? "Memproses..." : "Simpan penugasan"}
          </Button>
        </>
      )}
    </section>
  );
}

function ApprovalDetailContent({
  params,
}: {
  params: Promise<{ approvalId: string }>;
}) {
  const profile = useCurrentProfile();
  const { approvalId: rawApprovalId } = use(params);
  const approvalId = Number(rawApprovalId);
  const validApprovalId = Number.isInteger(approvalId) && approvalId > 0;
  const [detail, setDetail] = useState<ApprovalDetail | null>(null);
  const [timeline, setTimeline] = useState<RequestTimelineEntry[]>([]);
  const [loading, setLoading] = useState(validApprovalId);
  const [error, setError] = useState<unknown>(
    validApprovalId
      ? null
      : { status: 404, message: "Tugas persetujuan tidak ditemukan." },
  );

  const load = useCallback(async () => {
    if (!validApprovalId) return;
    try {
      const approvalResponse = await apiFetch<ApprovalDetail>(`/approvals/${approvalId}`);
      const requestResponse = await apiFetch<RequestTimelineEntry[]>(
        `/requests/${approvalResponse.data.request_id}/timeline`,
      );
      setDetail(approvalResponse.data);
      setTimeline(requestResponse.data);
      setError(null);
    } catch (caught) {
      setError(caught);
    } finally {
      setLoading(false);
    }
  }, [approvalId, validApprovalId]);

  useEffect(() => {
    if (!validApprovalId) return;
    let active = true;
    apiFetch<ApprovalDetail>(`/approvals/${approvalId}`)
      .then(async (approvalResponse) => {
        const requestResponse = await apiFetch<RequestTimelineEntry[]>(
          `/requests/${approvalResponse.data.request_id}/timeline`,
        );
        if (!active) return;
        setDetail(approvalResponse.data);
        setTimeline(requestResponse.data);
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
  }, [approvalId, validApprovalId]);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    return load();
  }, [load]);

  const errorMessage =
    isApiError(error) && error.status === 403
      ? "Anda tidak memiliki izin untuk melihat tugas ini."
      : isApiError(error) && error.status === 404
        ? "Tugas persetujuan tidak ditemukan atau tidak dapat diakses."
        : isApiError(error)
          ? error.message
          : "Koneksi ke server gagal. Periksa jaringan lalu coba lagi.";

  return (
    <AppShell title="Detail Persetujuan">
      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : error || !detail ? (
        <Alert tone="danger">{errorMessage}</Alert>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-5">
            <section className="border-2 border-ink bg-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-all text-xs font-bold text-gray-dark tabular">
                    {detail.request.request_number ?? "Draft"}
                  </p>
                  <h2 className="mt-1 break-words font-display text-2xl font-black">
                    {detail.request.title}
                  </h2>
                </div>
                <StatusBadge status={detail.request.status} />
              </div>
              <dl className="mt-5 grid gap-4 border-t-2 border-ink pt-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-bold text-gray-dark">Pemohon</dt>
                  <dd className="mt-1 text-sm font-bold">
                    {detail.request.requester?.name ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold text-gray-dark">Jenis</dt>
                  <dd className="mt-1 text-sm">
                    {detail.request.request_type?.name ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold text-gray-dark">Langkah aktif</dt>
                  <dd className="mt-1 text-sm">{detail.step?.step_name ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold text-gray-dark">Cycle</dt>
                  <dd className="mt-1 text-sm tabular">{detail.cycle_number}</dd>
                </div>
              </dl>
            </section>

            <section className="border-2 border-ink bg-surface p-4 sm:p-5">
              <h2 className="mb-4 font-display text-lg font-black">
                Data pengajuan snapshot
              </h2>
              <RequestFormFields
                schema={detail.request.form_schema_snapshot}
                values={detail.request.form_data}
                onChange={() => undefined}
                disabled
                idPrefix="approval-snapshot"
                requestId={detail.request_id}
                cycleNumber={detail.cycle_number}
                attachments={detail.request.attachments}
              />
            </section>
            {detail.request.attachments?.length ? (
              <RequestAttachmentsPanel
                requestId={detail.request_id}
                cycleNumber={detail.cycle_number}
                attachments={detail.request.attachments}
                editable={false}
                onChange={() => undefined}
              />
            ) : null}

            {timeline.length ? (
              <section className="border-2 border-ink bg-surface p-4 sm:p-5">
                <h2 className="mb-4 font-display text-lg font-black">Riwayat request</h2>
                <Timeline items={timelineItems(timeline)} />
              </section>
            ) : null}
            <RequestCommentsPanel requestId={detail.request_id} />
          </div>

          <aside>
            {detail.status === "pending" &&
            detail.request.status === "pending_approval" ? (
              <DecisionPanel approvalId={detail.id} onRefresh={refresh} />
            ) : (
              <Alert tone="info">Tugas ini sudah tidak menunggu keputusan.</Alert>
            )}
            {profile?.permissions.includes("approvals.reassign") &&
            detail.status === "pending" &&
            detail.request.status === "pending_approval" ? (
              <ApprovalReassignPanel
                approvalId={detail.id}
                requesterId={detail.request.requester?.id ?? 0}
                onComplete={refresh}
              />
            ) : null}
          </aside>
        </div>
      )}
    </AppShell>
  );
}

export default function ApprovalDetailPage({
  params,
}: {
  params: Promise<{ approvalId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <AppShell title="Detail Persetujuan">
          <Skeleton className="h-72 w-full" />
        </AppShell>
      }
    >
      <ApprovalDetailContent params={params} />
    </Suspense>
  );
}
