"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/ui/AppShell";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { Pagination } from "@/components/ui/Pagination";
import { apiFetch, isApiError } from "@/lib/api";
import type { ApprovalInboxItem } from "@/lib/types";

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

export default function ApprovalInboxPage() {
  const [rows, setRows] = useState<ApprovalInboxItem[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    let active = true;
    apiFetch<ApprovalInboxItem[]>(`/approvals/inbox?page=${page}&per_page=15`)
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
  }, [page]);

  const columns: Column<ApprovalInboxItem>[] = [
    {
      key: "request",
      header: "Permintaan",
      mobileLabel: "Permintaan",
      render: (row) => (
        <Link
          href={`/approvals/${row.id}`}
          className="font-bold underline decoration-2 underline-offset-4"
        >
          <span className="tabular block">{row.request_number ?? "Draft"}</span>
          <span className="block">{row.request_title}</span>
        </Link>
      ),
    },
    { key: "step", header: "Langkah", render: (row) => row.step_name ?? "—" },
    {
      key: "status",
      header: "Status",
      render: () => <StatusBadge status="pending_approval" />,
    },
    {
      key: "submitted",
      header: "Tanggal masuk",
      render: (row) => <time className="tabular">{formatDate(row.submitted_at)}</time>,
    },
  ];

  return (
    <AppShell title="Kotak Persetujuan">
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-gray-dark">Tugas pending</p>
          <h2 className="font-display text-2xl font-black">Persetujuan saya</h2>
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : error ? (
        <Alert tone="danger">
          {isApiError(error) && error.status === 403
            ? "Anda tidak memiliki izin untuk melihat kotak persetujuan."
            : isApiError(error)
              ? error.message
              : "Koneksi ke server gagal. Periksa jaringan lalu coba lagi."}
        </Alert>
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            empty={
              <EmptyState
                title="Tidak ada tugas"
                description="Tidak ada approval pending yang ditugaskan kepada Anda."
              />
            }
          />
          {rows.length ? (
            <div className="mt-5">
              <Pagination
                page={page}
                lastPage={lastPage}
                onChange={(nextPage) => {
                  setLoading(true);
                  setError(null);
                  setPage(nextPage);
                }}
              />
            </div>
          ) : null}
        </>
      )}
    </AppShell>
  );
}
