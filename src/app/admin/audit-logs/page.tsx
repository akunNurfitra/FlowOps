"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AppShell, useCurrentProfile } from "@/components/ui/AppShell";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Dialog } from "@/components/ui/Dialog";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { FormField, Input, Select } from "@/components/ui/FormControls";
import { Pagination } from "@/components/ui/Pagination";
import { apiFetch, isApiError } from "@/lib/api";
import type { AuditLogEntry } from "@/lib/types";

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

function AuditLogContent() {
  const profile = useCurrentProfile();
  const canView = profile?.permissions.includes("audit.view") ?? false;

  const [rows, setRows] = useState<AuditLogEntry[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(canView);
  const [error, setError] = useState<unknown>(null);
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [resourceTypeInput, setResourceTypeInput] = useState("");
  const [actionInput, setActionInput] = useState("");
  const [dateFromInput, setDateFromInput] = useState("");
  const [dateToInput, setDateToInput] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({
    search: "",
    resource_type: "",
    action: "",
    date_from: "",
    date_to: "",
  });

  const buildQuery = useCallback(
    (targetPage: number, filters: typeof appliedFilters) => {
      const params = new URLSearchParams({
        page: String(targetPage),
        per_page: "15",
      });
      if (filters.search) params.set("search", filters.search);
      if (filters.resource_type) params.set("resource_type", filters.resource_type);
      if (filters.action) params.set("action", filters.action);
      if (filters.date_from) params.set("date_from", filters.date_from);
      if (filters.date_to) params.set("date_to", filters.date_to);
      return `/audit-logs?${params.toString()}`;
    },
    [],
  );

  useEffect(() => {
    if (!canView) return;

    let active = true;
    apiFetch<AuditLogEntry[]>(buildQuery(page, appliedFilters))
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
  }, [appliedFilters, buildQuery, canView, page]);

  function applyFilters(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setPage(1);
    setAppliedFilters({
      search: searchInput.trim(),
      resource_type: resourceTypeInput.trim(),
      action: actionInput.trim(),
      date_from: dateFromInput,
      date_to: dateToInput,
    });
  }

  function resetFilters() {
    setSearchInput("");
    setResourceTypeInput("");
    setActionInput("");
    setDateFromInput("");
    setDateToInput("");
    setLoading(true);
    setPage(1);
    setAppliedFilters({
      search: "",
      resource_type: "",
      action: "",
      date_from: "",
      date_to: "",
    });
  }

  if (!canView) {
    return (
      <Alert tone="danger">
        Anda tidak memiliki izin untuk melihat audit log.
      </Alert>
    );
  }

  const columns: Column<AuditLogEntry>[] = [
    {
      key: "created_at",
      header: "Waktu",
      render: (row) => <time className="tabular">{formatDate(row.created_at)}</time>,
    },
    {
      key: "actor",
      header: "Actor",
      render: (row) => row.actor?.name ?? "Sistem",
    },
    {
      key: "action",
      header: "Aksi",
      render: (row) => <span className="font-bold">{row.action}</span>,
    },
    {
      key: "target",
      header: "Target",
      render: (row) => (
        <span className="tabular">
          {row.target.resource_type}
          {row.target.resource_id !== null ? ` #${row.target.resource_id}` : ""}
        </span>
      ),
    },
    {
      key: "correlation",
      header: "Correlation ID",
      render: (row) => (
        <span className="break-all font-mono text-xs">
          {row.correlation_id ?? "—"}
        </span>
      ),
    },
    {
      key: "detail",
      header: "Metadata",
      render: (row) => (
        <Button variant="secondary" onClick={() => setSelectedLog(row)}>
          Detail
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold text-gray-dark">Jejak aktivitas sistem (read-only)</p>
        <h2 className="font-display text-2xl font-black">Audit Log</h2>
      </div>

      <form
        onSubmit={applyFilters}
        className="grid gap-3 border-2 border-ink bg-surface p-4 sm:grid-cols-2 lg:grid-cols-6"
      >
        <FormField label="Pencarian" htmlFor="audit-search">
          <Input
            id="audit-search"
            placeholder="Actor, aksi, atau ID..."
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </FormField>
        <FormField label="Target" htmlFor="audit-resource">
          <Select
            id="audit-resource"
            value={resourceTypeInput}
            onChange={(event) => setResourceTypeInput(event.target.value)}
          >
            <option value="">Semua target</option>
            <option value="user">user</option>
            <option value="request">request</option>
            <option value="approval">approval</option>
            <option value="request_type">request_type</option>
            <option value="workflow">workflow</option>
            <option value="workflow_version">workflow_version</option>
          </Select>
        </FormField>
        <FormField label="Aksi" htmlFor="audit-action">
          <Input
            id="audit-action"
            placeholder="cth: auth.login"
            value={actionInput}
            onChange={(event) => setActionInput(event.target.value)}
          />
        </FormField>
        <FormField label="Dari tanggal" htmlFor="audit-from">
          <Input
            id="audit-from"
            type="date"
            value={dateFromInput}
            onChange={(event) => setDateFromInput(event.target.value)}
          />
        </FormField>
        <FormField label="Sampai tanggal" htmlFor="audit-to">
          <Input
            id="audit-to"
            type="date"
            value={dateToInput}
            onChange={(event) => setDateToInput(event.target.value)}
          />
        </FormField>
        <div className="flex items-end gap-2">
          <Button type="submit" className="flex-1">
            Filter
          </Button>
          <Button type="button" variant="secondary" onClick={resetFilters}>
            Reset
          </Button>
        </div>
      </form>

      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : error ? (
        <Alert tone="danger">
          {isApiError(error) && error.status === 403
            ? "Anda tidak memiliki izin untuk melihat audit log."
            : isApiError(error)
              ? error.message
              : "Gagal memuat audit log. Coba lagi."}
        </Alert>
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            empty={
              <EmptyState
                title="Tidak ada catatan audit"
                description="Belum ada aktivitas yang cocok dengan filter yang dipilih."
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

      <Dialog
        open={selectedLog !== null}
        onClose={() => setSelectedLog(null)}
        title={selectedLog ? `Detail Audit: ${selectedLog.action}` : "Detail Audit"}
      >
        {selectedLog ? (
          <div className="space-y-3 text-sm">
            <dl className="grid gap-2 border-b-2 border-ink pb-3 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-bold text-gray-dark">Actor</dt>
                <dd>{selectedLog.actor?.name ?? "Sistem"}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-gray-dark">Hasil</dt>
                <dd>{selectedLog.result}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-gray-dark">Target</dt>
                <dd className="tabular">
                  {selectedLog.target.resource_type}
                  {selectedLog.target.resource_id !== null
                    ? ` #${selectedLog.target.resource_id}`
                    : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-gray-dark">IP Address</dt>
                <dd className="tabular">{selectedLog.ip_address ?? "—"}</dd>
              </div>
            </dl>
            <div>
              <p className="text-xs font-bold text-gray-dark">Old values</p>
              <pre className="mt-1 overflow-x-auto border-2 border-ink bg-paper p-2 text-xs">
                {JSON.stringify(selectedLog.old_values, null, 2)}
              </pre>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-dark">New values</p>
              <pre className="mt-1 overflow-x-auto border-2 border-ink bg-paper p-2 text-xs">
                {JSON.stringify(selectedLog.new_values, null, 2)}
              </pre>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-dark">Metadata</p>
              <pre className="mt-1 overflow-x-auto border-2 border-ink bg-paper p-2 text-xs">
                {JSON.stringify(selectedLog.metadata, null, 2)}
              </pre>
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}

export default function AuditLogsPage() {
  return (
    <AppShell title="Audit Log">
      <AuditLogContent />
    </AppShell>
  );
}
