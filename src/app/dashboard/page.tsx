"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell, useCurrentProfile } from "@/components/ui/AppShell";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { apiFetch, isApiError } from "@/lib/api";
import type { DashboardActivityItem, DashboardSummary } from "@/lib/types";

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

function StatCard({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number;
  tone?: "default" | "lime" | "blue";
}) {
  const toneClass =
    tone === "lime"
      ? "bg-lime text-ink"
      : tone === "blue"
        ? "bg-blue text-white"
        : "bg-surface text-ink";

  return (
    <article className={`border-2 border-ink p-4 ${toneClass}`}>
      <p className="text-xs font-bold uppercase tracking-wide opacity-80">{label}</p>
      <p className="mt-2 font-display text-3xl font-black tabular">{value}</p>
    </article>
  );
}

function DashboardContent() {
  const profile = useCurrentProfile();
  const permissions = profile?.permissions ?? [];
  const canViewDashboard = permissions.includes("dashboard.view");
  const canViewActivity = permissions.includes("dashboard.activity.view");
  const canCreateRequest = permissions.includes("requests.create");
  const canViewOwnRequests = permissions.includes("requests.view-own");
  const canViewApprovals = permissions.includes("approvals.inbox.view");
  const canViewAudit = permissions.includes("audit.view");

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [activity, setActivity] = useState<DashboardActivityItem[]>([]);
  const [loading, setLoading] = useState(canViewDashboard);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (!canViewDashboard) return;

    let active = true;
    const summaryPromise = apiFetch<DashboardSummary>("/dashboard/summary");
    const activityPromise = canViewActivity
      ? apiFetch<DashboardActivityItem[]>("/dashboard/recent-activity?limit=10")
      : Promise.resolve({ data: [] as DashboardActivityItem[] });

    Promise.all([summaryPromise, activityPromise])
      .then(([summaryResponse, activityResponse]) => {
        if (!active) return;
        setSummary(summaryResponse.data);
        setActivity(activityResponse.data);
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
  }, [canViewActivity, canViewDashboard]);

  if (!canViewDashboard) {
    return (
      <Alert tone="danger">
        Akun Anda tidak memiliki izin untuk membuka ringkasan dashboard.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4 border-2 border-ink bg-surface p-4 sm:p-5">
        <div>
          <p className="text-xs font-bold text-gray-dark">Ringkasan operasional</p>
          <h2 className="mt-1 font-display text-2xl font-black">
            Halo, {profile?.name ?? "Pengguna"}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {canCreateRequest ? (
            <Link
              href="/requests/new"
              className="inline-flex min-h-11 items-center border-2 border-ink bg-blue px-4 py-2 text-sm font-bold text-white shadow-[3px_3px_0_var(--ink)]"
            >
              Buat Permintaan
            </Link>
          ) : null}
          {canViewApprovals ? (
            <Link
              href="/approvals"
              className="inline-flex min-h-11 items-center border-2 border-ink bg-lime px-4 py-2 text-sm font-bold text-ink"
            >
              Kotak Persetujuan
            </Link>
          ) : null}
          {canViewOwnRequests ? (
            <Link
              href="/requests"
              className="inline-flex min-h-11 items-center border-2 border-ink bg-paper px-4 py-2 text-sm font-bold text-ink"
            >
              Permintaan Saya
            </Link>
          ) : null}
          {canViewAudit ? (
            <Link
              href="/admin/audit-logs"
              className="inline-flex min-h-11 items-center border-2 border-ink bg-paper px-4 py-2 text-sm font-bold text-ink"
            >
              Audit Log
            </Link>
          ) : null}
        </div>
      </section>

      {error ? (
        <Alert tone="danger">
          {isApiError(error)
            ? error.message
            : "Gagal memuat dashboard. Periksa koneksi backend lalu coba lagi."}
        </Alert>
      ) : null}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : summary ? (
        <>
          <section aria-label="Notifikasi belum dibaca" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              href="/notifications"
              className="block border-2 border-ink bg-surface p-4 hover:bg-paper"
            >
              <p className="text-xs font-bold uppercase tracking-wide text-gray-dark">
                Notifikasi belum dibaca
              </p>
              <p className="mt-2 font-display text-3xl font-black tabular">
                {summary.unread_notifications}
              </p>
              <span className="mt-2 inline-block text-xs font-bold underline">
                Buka notifikasi
              </span>
            </Link>

            {summary.approver ? (
              <>
                <StatCard
                  label="Menunggu keputusan saya"
                  value={summary.approver.pending_count}
                  tone="lime"
                />
                <StatCard
                  label="Diputuskan (7 hari)"
                  value={summary.approver.decided_last_7_days}
                />
              </>
            ) : null}
          </section>

          {summary.requester ? (
            <section aria-labelledby="requester-summary-heading" className="space-y-3">
              <h3 id="requester-summary-heading" className="font-display text-lg font-black">
                Permintaan Saya
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard label="Draft" value={summary.requester.draft} />
                <StatCard
                  label="Menunggu Persetujuan"
                  value={summary.requester.pending_approval}
                  tone="blue"
                />
                <StatCard
                  label="Perlu Revisi"
                  value={summary.requester.revision_required}
                  tone="lime"
                />
                <StatCard label="Selesai" value={summary.requester.completed} />
              </div>
            </section>
          ) : null}

          {summary.admin ? (
            <section aria-labelledby="admin-summary-heading" className="space-y-3">
              <h3 id="admin-summary-heading" className="font-display text-lg font-black">
                Ringkasan Administrasi
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {summary.admin.requests_total !== null ? (
                  <StatCard label="Total Permintaan" value={summary.admin.requests_total} />
                ) : null}
                {summary.admin.requests_pending !== null ? (
                  <StatCard
                    label="Permintaan Pending"
                    value={summary.admin.requests_pending}
                    tone="blue"
                  />
                ) : null}
                {summary.admin.active_workflows !== null ? (
                  <StatCard label="Workflow Aktif" value={summary.admin.active_workflows} />
                ) : null}
                {summary.admin.active_request_types !== null ? (
                  <StatCard
                    label="Jenis Permintaan Aktif"
                    value={summary.admin.active_request_types}
                  />
                ) : null}
              </div>
            </section>
          ) : null}

          {summary.auditor ? (
            <section aria-labelledby="auditor-summary-heading" className="space-y-3">
              <h3 id="auditor-summary-heading" className="font-display text-lg font-black">
                Ringkasan Audit
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  label="Event Audit (24 jam)"
                  value={summary.auditor.events_last_24h}
                  tone="lime"
                />
                <StatCard label="Total Event Audit" value={summary.auditor.events_total} />
              </div>
            </section>
          ) : null}

          {canViewActivity ? (
            <section
              aria-labelledby="recent-activity-heading"
              className="border-2 border-ink bg-surface p-4 sm:p-5"
            >
              <h3 id="recent-activity-heading" className="font-display text-lg font-black">
                Aktivitas Terbaru
              </h3>
              {activity.length ? (
                <ul className="mt-4 divide-y-2 divide-ink border-t-2 border-ink">
                  {activity.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="font-bold">{item.title}</p>
                        <p className="mt-0.5 text-sm text-gray-dark">
                          {item.detail}
                          {item.actor ? ` · ${item.actor.name}` : ""}
                        </p>
                      </div>
                      <time className="text-xs font-bold text-gray-dark tabular">
                        {formatDate(item.created_at)}
                      </time>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-4">
                  <EmptyState
                    title="Belum ada aktivitas"
                    description="Aktivitas pengajuan, persetujuan, atau konfigurasi akan tampil di sini."
                  />
                </div>
              )}
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AppShell title="Dashboard">
      <DashboardContent />
    </AppShell>
  );
}
