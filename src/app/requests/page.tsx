"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell, useCurrentProfile } from "@/components/ui/AppShell";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { Pagination } from "@/components/ui/Pagination";
import { apiFetch, isApiError } from "@/lib/api";
import type { RequestRecord } from "@/lib/types";

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function RequestListContent() {
  const profile = useCurrentProfile();
  const [rows, setRows] = useState<RequestRecord[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    let active = true;
    apiFetch<RequestRecord[]>(`/requests?page=${page}&per_page=15`)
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

  const columns: Column<RequestRecord>[] = [
    {
      key: "request",
      header: "Permintaan",
      mobileLabel: "Permintaan",
      render: (row) => (
        <Link
          href={`/requests/${row.id}`}
          className="font-bold underline decoration-2 underline-offset-4"
        >
          <span className="tabular block">{row.request_number ?? "Draft"}</span>
          <span className="block">{row.title}</span>
        </Link>
      ),
    },
    {
      key: "type",
      header: "Jenis",
      render: (row) => row.request_type?.name ?? "—",
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "created",
      header: "Dibuat",
      render: (row) => <time className="tabular">{formatDate(row.created_at)}</time>,
    },
  ];

  const canCreate = profile?.permissions.includes("requests.create") ?? false;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-gray-dark">Riwayat dan draft</p>
          <h2 className="font-display text-2xl font-black">Permintaan saya</h2>
        </div>
        {canCreate ? (
          <Link
            href="/requests/new"
            className="inline-flex min-h-11 items-center border-2 border-ink bg-blue px-4 py-2 text-sm font-bold text-white shadow-[3px_3px_0_var(--ink)]"
          >
            Buat permintaan
          </Link>
        ) : null}
      </div>

      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : error ? (
        <Alert tone="danger">
          {isApiError(error) && error.status === 403
            ? "Anda tidak memiliki izin untuk melihat daftar permintaan."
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
                title="Belum ada permintaan"
                description="Draft dan request yang Anda ajukan akan muncul di sini."
                action={
                  canCreate ? (
                    <Link
                      href="/requests/new"
                      className="font-bold underline decoration-2 underline-offset-4"
                    >
                      Buat permintaan pertama
                    </Link>
                  ) : undefined
                }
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
    </>
  );
}

export default function RequestListPage() {
  return (
    <AppShell title="Permintaan Saya">
      <RequestListContent />
    </AppShell>
  );
}
