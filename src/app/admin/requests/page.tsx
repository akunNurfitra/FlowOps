"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/ui/AppShell";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { Pagination } from "@/components/ui/Pagination";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { apiFetch, isApiError } from "@/lib/api";
import type { RequestRecord, RequestStatus } from "@/lib/types";

const statuses: Array<{ value: RequestStatus | ""; label: string }> = [
  { value: "", label: "Semua status" },
  { value: "draft", label: "Draft" },
  { value: "pending_approval", label: "Menunggu persetujuan" },
  { value: "revision_required", label: "Perlu revisi" },
  { value: "rejected", label: "Ditolak" },
  { value: "completed", label: "Selesai" },
  { value: "cancelled", label: "Dibatalkan" },
];

function AdminRequestsContent() {
  const [rows, setRows] = useState<RequestRecord[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [status, setStatus] = useState<RequestStatus | "">("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(page), per_page: "20" });
    if (status) params.set("status", status);
    apiFetch<RequestRecord[]>(`/requests?${params}`)
      .then((response) => {
        if (!active) return;
        setRows(response.data);
        setLastPage(Number(response.meta?.last_page ?? 1));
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
  }, [page, status]);

  const columns: Column<RequestRecord>[] = [
    {
      key: "request",
      header: "Permintaan",
      render: (row) => (
        <div className="min-w-0">
          <p className="break-all text-xs text-gray-dark tabular">
            {row.request_number ?? `Draft #${row.id}`}
          </p>
          <p className="break-words font-bold">{row.title}</p>
        </div>
      ),
    },
    {
      key: "requester",
      header: "Pemohon",
      render: (row) => row.requester?.name ?? "—",
    },
    {
      key: "request_type",
      header: "Jenis",
      render: (row) => row.request_type?.name ?? "—",
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "created_at",
      header: "Dibuat",
      render: (row) => {
        const date = new Date(row.created_at);
        return (
          <time className="tabular">
            {Number.isNaN(date.getTime())
              ? "—"
              : new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(date)}
          </time>
        );
      },
    },
    {
      key: "detail",
      header: "Detail",
      render: (row) => (
        <Link
          href={`/requests/${row.id}`}
          className="font-bold underline underline-offset-2"
        >
          Metadata
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold text-gray-dark">
          Tampilan metadata saja; konten form dan lampiran tidak disertakan.
        </p>
        <h2 className="font-display text-2xl font-black">Semua Permintaan</h2>
      </div>
      <label className="grid max-w-sm gap-1 text-sm font-bold" htmlFor="request-status">
        Filter status
        <select
          id="request-status"
          className="min-h-11 border-2 border-ink bg-surface px-3"
          value={status}
          onChange={(event) => {
            setLoading(true);
            setPage(1);
            setStatus(event.target.value as RequestStatus | "");
          }}
        >
          {statuses.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </label>

      {error ? (
        <Alert tone="danger">
          {isApiError(error) && error.status === 403
            ? "Anda tidak memiliki izin melihat metadata semua permintaan."
            : isApiError(error)
              ? error.message
              : "Data permintaan gagal dimuat."}
        </Alert>
      ) : null}
      {loading ? (
        <Skeleton className="h-56 w-full" />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            empty={
              <EmptyState
                title="Tidak ada permintaan"
                description="Belum ada permintaan yang cocok dengan filter."
              />
            }
          />
          {rows.length ? (
            <Pagination
              page={page}
              lastPage={lastPage}
              onChange={(nextPage) => {
                setLoading(true);
                setPage(nextPage);
              }}
            />
          ) : null}
        </>
      )}
    </div>
  );
}

export default function AdminRequestsPage() {
  return (
    <AppShell title="Semua Permintaan">
      <AdminRequestsContent />
    </AppShell>
  );
}
